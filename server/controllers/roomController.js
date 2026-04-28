const { validationResult } = require('express-validator');
const { Room, Building, User, Meter, SystemLog } = require('../models');
const { Op } = require('sequelize');

const getRooms = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      search = '',
      building_id = '',
      floor = '',
      status = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {};

    if (search) {
      whereClause.room_no = { [Op.like]: `%${search}%` };
    }

    if (building_id) {
      whereClause.building_id = building_id;
    }

    if (floor) {
      whereClause.floor = floor;
    }

    if (status) {
      whereClause.status = status;
    }

    const { count, rows: rooms } = await Room.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Building,
          as: 'building'
        },
        {
          model: User,
          as: 'occupants',
          attributes: ['id', 'username', 'name', 'phone']
        },
        {
          model: Meter,
          as: 'meters'
        }
      ],
      offset,
      limit,
      order: [['room_no', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        rooms,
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

const getRoomById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const room = await Room.findByPk(id, {
      include: [
        {
          model: Building,
          as: 'building'
        },
        {
          model: User,
          as: 'occupants',
          attributes: ['id', 'username', 'name', 'phone', 'email']
        },
        {
          model: Meter,
          as: 'meters'
        }
      ]
    });

    if (!room) {
      return res.status(404).json({ 
        success: false, 
        message: '房间不存在' 
      });
    }

    res.json({
      success: true,
      data: room
    });
  } catch (error) {
    next(error);
  }
};

const createRoom = async (req, res, next) => {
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
      room_no, 
      building_id, 
      floor, 
      capacity,
      room_type
    } = req.body;

    const existingRoom = await Room.findOne({ where: { room_no } });

    if (existingRoom) {
      return res.status(400).json({ 
        success: false, 
        message: '房间编号已存在' 
      });
    }

    const building = await Building.findByPk(building_id);

    if (!building) {
      return res.status(400).json({ 
        success: false, 
        message: '所属楼栋不存在' 
      });
    }

    const room = await Room.create({
      room_no,
      building_id,
      floor,
      capacity: capacity || 4,
      room_type: room_type || 'standard'
    });

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '创建房间',
      module: '房间管理',
      target_id: room.id,
      target_type: 'Room',
      status: 'success',
      ip_address: req.ip,
      request_data: { room_no, building_id }
    });

    res.status(201).json({
      success: true,
      message: '房间创建成功',
      data: room
    });
  } catch (error) {
    next(error);
  }
};

const updateRoom = async (req, res, next) => {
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
      floor, 
      capacity,
      room_type,
      status,
      water_meter_id,
      electric_meter_id
    } = req.body;

    const room = await Room.findByPk(id);

    if (!room) {
      return res.status(404).json({ 
        success: false, 
        message: '房间不存在' 
      });
    }

    room.floor = floor !== undefined ? floor : room.floor;
    room.capacity = capacity !== undefined ? capacity : room.capacity;
    room.room_type = room_type || room.room_type;
    room.status = status || room.status;
    room.water_meter_id = water_meter_id !== undefined ? water_meter_id : room.water_meter_id;
    room.electric_meter_id = electric_meter_id !== undefined ? electric_meter_id : room.electric_meter_id;
    room.updated_at = new Date();

    await room.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '更新房间',
      module: '房间管理',
      target_id: room.id,
      target_type: 'Room',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '房间更新成功',
      data: room
    });
  } catch (error) {
    next(error);
  }
};

const deleteRoom = async (req, res, next) => {
  try {
    const { id } = req.params;

    const room = await Room.findByPk(id, {
      include: [{ model: User, as: 'occupants' }]
    });

    if (!room) {
      return res.status(404).json({ 
        success: false, 
        message: '房间不存在' 
      });
    }

    if (room.occupants && room.occupants.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: '该房间还有入住人员，无法删除' 
      });
    }

    await room.destroy();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '删除房间',
      module: '房间管理',
      target_id: id,
      target_type: 'Room',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '房间删除成功'
    });
  } catch (error) {
    next(error);
  }
};

const getAvailableRooms = async (req, res, next) => {
  try {
    const { building_id = '' } = req.query;

    const whereClause = {
      status: 'available'
    };

    if (building_id) {
      whereClause.building_id = building_id;
    }

    const rooms = await Room.findAll({
      where: whereClause,
      include: [
        {
          model: Building,
          as: 'building'
        }
      ],
      order: [['room_no', 'ASC']]
    });

    res.json({
      success: true,
      data: rooms
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
  getAvailableRooms
};
