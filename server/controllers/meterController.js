const { validationResult } = require('express-validator');
const { Meter, Room, Building, SystemLog } = require('../models');
const { Op } = require('sequelize');

const getMeters = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      search = '',
      meter_type = '',
      room_id = '',
      status = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {};

    if (search) {
      whereClause.meter_no = { [Op.like]: `%${search}%` };
    }

    if (meter_type) {
      whereClause.meter_type = meter_type;
    }

    if (room_id) {
      whereClause.room_id = room_id;
    }

    if (status) {
      whereClause.status = status;
    }

    const { count, rows: meters } = await Meter.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Room,
          as: 'room',
          include: [
            {
              model: Building,
              as: 'building'
            }
          ]
        }
      ],
      offset,
      limit,
      order: [['meter_no', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        meters,
        pagination: {
          total: count,
          page: parseInt(page),
          pageSize: limit,
          totalPages: Math.ceil(count / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const getMeterById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const meter = await Meter.findByPk(id, {
      include: [
        {
          model: Room,
          as: 'room',
          include: [
            {
              model: Building,
              as: 'building'
            }
          ]
        }
      ]
    });

    if (!meter) {
      return res.status(404).json({ 
        success: false, 
        message: '表不存在' 
      });
    }

    res.json({
      success: true,
      data: meter
    });
  } catch (error) {
    next(error);
  }
};

const createMeter = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: '数据验证失败', 
        errors: errors.array() 
      });
    }

    const { 
      meter_no, 
      meter_type, 
      room_id, 
      initial_reading,
      install_date
    } = req.body;

    const existingMeter = await Meter.findOne({ where: { meter_no } });

    if (existingMeter) {
      return res.status(400).json({ 
        success: false, 
        message: '表编号已存在' 
      });
    }

    const room = await Room.findByPk(room_id);

    if (!room) {
      return res.status(400).json({ 
        success: false, 
        message: '所属房间不存在' 
      });
    }

    const meter = await Meter.create({
      meter_no,
      meter_type,
      room_id,
      initial_reading: initial_reading || 0,
      current_reading: initial_reading || 0,
      install_date: install_date || new Date()
    });

    if (meter_type === 'water' && !room.water_meter_id) {
      room.water_meter_id = meter.id;
      await room.save();
    } else if (meter_type === 'electric' && !room.electric_meter_id) {
      room.electric_meter_id = meter.id;
      await room.save();
    }

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '创建表',
      module: '表管理',
      target_id: meter.id,
      target_type: 'Meter',
      status: 'success',
      ip_address: req.ip,
      request_data: { meter_no, meter_type }
    });

    res.status(201).json({
      success: true,
      message: '表创建成功',
      data: meter
    });
  } catch (error) {
    next(error);
  }
};

const updateMeter = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: '数据验证失败', 
        errors: errors.array() 
      });
    }

    const { id } = req.params;
    const { 
      current_reading, 
      status,
      last_check_date
    } = req.body;

    const meter = await Meter.findByPk(id);

    if (!meter) {
      return res.status(404).json({ 
        success: false, 
        message: '表不存在' 
      });
    }

    meter.current_reading = current_reading !== undefined ? current_reading : meter.current_reading;
    meter.status = status || meter.status;
    meter.last_check_date = last_check_date || meter.last_check_date;
    meter.updated_at = new Date();

    await meter.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '更新表',
      module: '表管理',
      target_id: meter.id,
      target_type: 'Meter',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '表更新成功',
      data: meter
    });
  } catch (error) {
    next(error);
  }
};

const deleteMeter = async (req, res, next) => {
  try {
    const { id } = req.params;

    const meter = await Meter.findByPk(id);

    if (!meter) {
      return res.status(404).json({ 
        success: false, 
        message: '表不存在' 
      });
    }

    const room = await Room.findByPk(meter.room_id);
    if (room) {
      if (meter.meter_type === 'water' && room.water_meter_id === meter.id) {
        room.water_meter_id = null;
      } else if (meter.meter_type === 'electric' && room.electric_meter_id === meter.id) {
        room.electric_meter_id = null;
      }
      await room.save();
    }

    await meter.destroy();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '删除表',
      module: '表管理',
      target_id: id,
      target_type: 'Meter',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '表删除成功'
    });
  } catch (error) {
    next(error);
  }
};

const getMetersByRoom = async (req, res, next) => {
  try {
    const { room_id } = req.params;

    const meters = await Meter.findAll({
      where: { room_id },
      order: [['meter_type', 'ASC']]
    });

    res.json({
      success: true,
      data: meters
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMeters,
  getMeterById,
  createMeter,
  updateMeter,
  deleteMeter,
  getMetersByRoom
};
