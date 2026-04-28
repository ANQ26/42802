const { validationResult } = require('express-validator');
const { Usage, Meter, Room, Building, User, SystemLog } = require('../models');
const { Op, fn, col } = require('sequelize');

const getUsages = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      room_id = '',
      usage_type = '',
      billing_cycle = '',
      is_billed = '',
      is_abnormal = '',
      start_date = '',
      end_date = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {};

    if (room_id) {
      whereClause.room_id = room_id;
    }

    if (usage_type) {
      whereClause.usage_type = usage_type;
    }

    if (billing_cycle) {
      whereClause.billing_cycle = billing_cycle;
    }

    if (is_billed !== '') {
      whereClause.is_billed = is_billed === 'true';
    }

    if (is_abnormal !== '') {
      whereClause.is_abnormal = is_abnormal === 'true';
    }

    if (start_date || end_date) {
      whereClause.usage_date = {};
      if (start_date) {
        whereClause.usage_date[Op.gte] = new Date(start_date);
      }
      if (end_date) {
        whereClause.usage_date[Op.lte] = new Date(end_date);
      }
    }

    const { count, rows: usages } = await Usage.findAndCountAll({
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
        },
        {
          model: Meter,
          as: 'meter'
        }
      ],
      offset,
      limit,
      order: [['usage_date', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        usages,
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

const getUsageById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const usage = await Usage.findByPk(id, {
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
        },
        {
          model: Meter,
          as: 'meter'
        }
      ]
    });

    if (!usage) {
      return res.status(404).json({ 
        success: false, 
        message: '用量记录不存在' 
      });
    }

    res.json({
      success: true,
      data: usage
    });
  } catch (error) {
    next(error);
  }
};

const createUsage = async (req, res, next) => {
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
      room_id, 
      meter_id, 
      usage_type, 
      start_reading,
      end_reading,
      usage_amount,
      usage_date,
      billing_cycle
    } = req.body;

    const room = await Room.findByPk(room_id);
    if (!room) {
      return res.status(400).json({ 
        success: false, 
        message: '房间不存在' 
      });
    }

    const meter = await Meter.findByPk(meter_id);
    if (!meter) {
      return res.status(400).json({ 
        success: false, 
        message: '表不存在' 
      });
    }

    const calculatedUsage = usage_amount !== undefined ? usage_amount : (end_reading - start_reading);

    const isAbnormal = calculatedUsage < 0;

    const usage = await Usage.create({
      room_id,
      meter_id,
      usage_type,
      start_reading,
      end_reading,
      usage_amount: calculatedUsage,
      usage_date: usage_date || new Date(),
      billing_cycle,
      is_abnormal: isAbnormal,
      abnormal_reason: isAbnormal ? '用量为负数' : null
    });

    if (!isAbnormal) {
      meter.current_reading = end_reading;
      await meter.save();
    }

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '创建用量记录',
      module: '用量管理',
      target_id: usage.id,
      target_type: 'Usage',
      status: 'success',
      ip_address: req.ip,
      request_data: { room_id, usage_type, usage_amount: calculatedUsage }
    });

    res.status(201).json({
      success: true,
      message: '用量记录创建成功',
      data: usage
    });
  } catch (error) {
    next(error);
  }
};

const updateUsage = async (req, res, next) => {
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
      start_reading,
      end_reading,
      usage_amount,
      is_billed,
      is_abnormal,
      abnormal_reason
    } = req.body;

    const usage = await Usage.findByPk(id);

    if (!usage) {
      return res.status(404).json({ 
        success: false, 
        message: '用量记录不存在' 
      });
    }

    if (start_reading !== undefined) usage.start_reading = start_reading;
    if (end_reading !== undefined) usage.end_reading = end_reading;
    if (usage_amount !== undefined) usage.usage_amount = usage_amount;
    if (is_billed !== undefined) usage.is_billed = is_billed;
    if (is_abnormal !== undefined) usage.is_abnormal = is_abnormal;
    if (abnormal_reason !== undefined) usage.abnormal_reason = abnormal_reason;
    usage.updated_at = new Date();

    await usage.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '更新用量记录',
      module: '用量管理',
      target_id: usage.id,
      target_type: 'Usage',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '用量记录更新成功',
      data: usage
    });
  } catch (error) {
    next(error);
  }
};

const batchCreateUsage = async (req, res, next) => {
  try {
    const { usages, billing_cycle } = req.body;

    if (!usages || !Array.isArray(usages) || usages.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: '请提供有效的用量数据' 
      });
    }

    const createdUsages = [];
    const errors = [];

    for (const usageData of usages) {
      try {
        const { room_id, meter_id, usage_type, start_reading, end_reading } = usageData;

        const room = await Room.findByPk(room_id);
        const meter = await Meter.findByPk(meter_id);

        if (!room || !meter) {
          errors.push({ room_id, meter_id, error: '房间或表不存在' });
          continue;
        }

        const usage_amount = end_reading - start_reading;
        const isAbnormal = usage_amount < 0;

        const usage = await Usage.create({
          room_id,
          meter_id,
          usage_type,
          start_reading,
          end_reading,
          usage_amount,
          billing_cycle,
          usage_date: new Date(),
          is_abnormal: isAbnormal,
          abnormal_reason: isAbnormal ? '用量为负数' : null
        });

        if (!isAbnormal) {
          meter.current_reading = end_reading;
          await meter.save();
        }

        createdUsages.push(usage);
      } catch (err) {
        errors.push({ usageData, error: err.message });
      }
    }

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '批量创建用量记录',
      module: '用量管理',
      status: 'success',
      ip_address: req.ip,
      request_data: { count: createdUsages.length, billing_cycle }
    });

    res.status(201).json({
      success: true,
      message: `成功创建 ${createdUsages.length} 条用量记录`,
      data: {
        created: createdUsages.length,
        errors: errors.length > 0 ? errors : undefined
      }
    });
  } catch (error) {
    next(error);
  }
};

const getMyUsage = async (req, res, next) => {
  try {
    const { billing_cycle = '', usage_type = '' } = req.query;

    const user = await User.findByPk(req.user.id);

    if (!user || !user.room_id) {
      return res.status(404).json({ 
        success: false, 
        message: '用户未分配宿舍' 
      });
    }

    const whereClause = {
      room_id: user.room_id
    };

    if (billing_cycle) {
      whereClause.billing_cycle = billing_cycle;
    }

    if (usage_type) {
      whereClause.usage_type = usage_type;
    }

    const usages = await Usage.findAll({
      where: whereClause,
      include: [
        {
          model: Meter,
          as: 'meter'
        }
      ],
      order: [['usage_date', 'DESC']]
    });

    const waterTotal = usages
      .filter(u => u.usage_type === 'water')
      .reduce((sum, u) => sum + parseFloat(u.usage_amount), 0);
    
    const electricTotal = usages
      .filter(u => u.usage_type === 'electric')
      .reduce((sum, u) => sum + parseFloat(u.usage_amount), 0);

    res.json({
      success: true,
      data: {
        usages,
        summary: {
          waterTotal,
          electricTotal,
          totalRecords: usages.length
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const getUsageSummary = async (req, res, next) => {
  try {
    const { billing_cycle, building_id, start_date, end_date } = req.query;

    const whereClause = {};

    if (billing_cycle) {
      whereClause.billing_cycle = billing_cycle;
    }

    if (start_date || end_date) {
      whereClause.usage_date = {};
      if (start_date) whereClause.usage_date[Op.gte] = new Date(start_date);
      if (end_date) whereClause.usage_date[Op.lte] = new Date(end_date);
    }

    let roomInclude = {
      model: Room,
      as: 'room',
      attributes: ['id', 'building_id']
    };

    if (building_id) {
      roomInclude.where = { building_id };
    }

    const usages = await Usage.findAll({
      where: whereClause,
      include: [roomInclude],
      attributes: [
        'usage_type',
        [fn('SUM', col('usage_amount')), 'total_usage']
      ],
      group: ['usage_type']
    });

    const waterUsage = usages.find(u => u.usage_type === 'water')?.dataValues.total_usage || 0;
    const electricUsage = usages.find(u => u.usage_type === 'electric')?.dataValues.total_usage || 0;

    res.json({
      success: true,
      data: {
        summary: {
          waterUsage: parseFloat(waterUsage),
          electricUsage: parseFloat(electricUsage)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsages,
  getUsageById,
  createUsage,
  updateUsage,
  batchCreateUsage,
  getMyUsage,
  getUsageSummary
};
