const { validationResult } = require('express-validator');
const { Repair, Room, Building, User, SystemLog } = require('../models');
const { Op, fn, col } = require('sequelize');

const generateRepairNo = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `RPR${year}${month}${day}${random}`;
};

const getRepairs = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      search = '',
      repair_type = '',
      status = '',
      priority = '',
      building_id = '',
      assigned_to = '',
      start_date = '',
      end_date = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        { repair_no: { [Op.like]: `%${search}%` } },
        { title: { [Op.like]: `%${search}%` } }
      ];
    }

    if (repair_type) {
      whereClause.repair_type = repair_type;
    }

    if (status) {
      whereClause.status = status;
    }

    if (priority) {
      whereClause.priority = priority;
    }

    if (assigned_to) {
      whereClause.assigned_to = assigned_to;
    }

    if (start_date || end_date) {
      whereClause.created_at = {};
      if (start_date) {
        whereClause.created_at[Op.gte] = new Date(start_date);
      }
      if (end_date) {
        whereClause.created_at[Op.lte] = new Date(end_date);
      }
    }

    let roomInclude = {
      model: Room,
      as: 'room',
      include: [
        {
          model: Building,
          as: 'building'
        }
      ]
    };

    if (building_id) {
      roomInclude.where = { building_id };
    }

    const { count, rows: repairs } = await Repair.findAndCountAll({
      where: whereClause,
      include: [
        roomInclude,
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'name', 'phone']
        },
        {
          model: User,
          as: 'assigned_user',
          attributes: ['id', 'username', 'name', 'phone']
        }
      ],
      offset,
      limit,
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        repairs,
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

const getRepairById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const repair = await Repair.findByPk(id, {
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
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'name', 'phone']
        },
        {
          model: User,
          as: 'assigned_user',
          attributes: ['id', 'username', 'name', 'phone']
        }
      ]
    });

    if (!repair) {
      return res.status(404).json({ 
        success: false, 
        message: '报修工单不存在' 
      });
    }

    res.json({
      success: true,
      data: repair
    });
  } catch (error) {
    next(error);
  }
};

const createRepair = async (req, res, next) => {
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
      repair_type, 
      title, 
      description, 
      contact_phone,
      images,
      priority
    } = req.body;

    const user = await User.findByPk(req.user.id);

    if (!user || !user.room_id) {
      return res.status(400).json({ 
        success: false, 
        message: '用户未分配宿舍，无法提交报修' 
      });
    }

    const repair = await Repair.create({
      repair_no: generateRepairNo(),
      user_id: req.user.id,
      room_id: user.room_id,
      repair_type,
      title,
      description,
      contact_phone: contact_phone || user.phone,
      images,
      priority: priority || 'medium',
      status: 'pending'
    });

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '提交报修',
      module: '报修管理',
      target_id: repair.id,
      target_type: 'Repair',
      status: 'success',
      ip_address: req.ip,
      request_data: { repair_type, title }
    });

    res.status(201).json({
      success: true,
      message: '报修提交成功',
      data: repair
    });
  } catch (error) {
    next(error);
  }
};

const assignRepair = async (req, res, next) => {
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
    const { assigned_to, estimated_time } = req.body;

    const repair = await Repair.findByPk(id);

    if (!repair) {
      return res.status(404).json({ 
        success: false, 
        message: '报修工单不存在' 
      });
    }

    if (repair.status !== 'pending') {
      return res.status(400).json({ 
        success: false, 
        message: '只能派单给待处理的工单' 
      });
    }

    const assignedUser = await User.findByPk(assigned_to);

    if (!assignedUser) {
      return res.status(400).json({ 
        success: false, 
        message: '维修人员不存在' 
      });
    }

    repair.assigned_to = assigned_to;
    repair.estimated_time = estimated_time;
    repair.status = 'assigned';
    repair.updated_at = new Date();

    await repair.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '派单',
      module: '报修管理',
      target_id: repair.id,
      target_type: 'Repair',
      status: 'success',
      ip_address: req.ip,
      request_data: { assigned_to, estimated_time }
    });

    res.json({
      success: true,
      message: '派单成功',
      data: repair
    });
  } catch (error) {
    next(error);
  }
};

const updateRepairStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, repair_remark } = req.body;

    const repair = await Repair.findByPk(id);

    if (!repair) {
      return res.status(404).json({ 
        success: false, 
        message: '报修工单不存在' 
      });
    }

    const validTransitions = {
      'pending': ['assigned', 'cancelled'],
      'assigned': ['in_progress', 'cancelled'],
      'in_progress': ['completed'],
      'completed': [],
      'cancelled': []
    };

    if (!validTransitions[repair.status]?.includes(status)) {
      return res.status(400).json({ 
        success: false, 
        message: `无法从 ${repair.status} 状态更新到 ${status} 状态` 
      });
    }

    repair.status = status;
    repair.repair_remark = repair_remark || repair.repair_remark;
    repair.updated_at = new Date();

    if (status === 'in_progress') {
      repair.actual_start_time = new Date();
    }

    if (status === 'completed') {
      repair.actual_end_time = new Date();
    }

    await repair.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '更新工单状态',
      module: '报修管理',
      target_id: repair.id,
      target_type: 'Repair',
      status: 'success',
      ip_address: req.ip,
      request_data: { status }
    });

    res.json({
      success: true,
      message: '工单状态更新成功',
      data: repair
    });
  } catch (error) {
    next(error);
  }
};

const submitReview = async (req, res, next) => {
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
    const { rating, comment } = req.body;

    const repair = await Repair.findByPk(id);

    if (!repair) {
      return res.status(404).json({ 
        success: false, 
        message: '报修工单不存在' 
      });
    }

    if (repair.status !== 'completed') {
      return res.status(400).json({ 
        success: false, 
        message: '只能评价已完成的工单' 
      });
    }

    if (repair.user_id !== req.user.id) {
      return res.status(403).json({ 
        success: false, 
        message: '只能评价自己的工单' 
      });
    }

    if (repair.rating) {
      return res.status(400).json({ 
        success: false, 
        message: '该工单已评价过' 
      });
    }

    repair.rating = rating;
    repair.comment = comment;
    repair.commented_at = new Date();
    repair.updated_at = new Date();

    await repair.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '评价工单',
      module: '报修管理',
      target_id: repair.id,
      target_type: 'Repair',
      status: 'success',
      ip_address: req.ip,
      request_data: { rating }
    });

    res.json({
      success: true,
      message: '评价提交成功',
      data: repair
    });
  } catch (error) {
    next(error);
  }
};

const getMyRepairs = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      status = '',
      repair_type = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {
      user_id: req.user.id
    };

    if (status) {
      whereClause.status = status;
    }

    if (repair_type) {
      whereClause.repair_type = repair_type;
    }

    const { count, rows: repairs } = await Repair.findAndCountAll({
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
          model: User,
          as: 'assigned_user',
          attributes: ['id', 'name', 'phone']
        }
      ],
      offset,
      limit,
      order: [['created_at', 'DESC']]
    });

    const pendingCount = await Repair.count({
      where: { user_id: req.user.id, status: 'pending' }
    });

    const inProgressCount = await Repair.count({
      where: { user_id: req.user.id, status: { [Op.in]: ['assigned', 'in_progress'] } }
    });

    const completedCount = await Repair.count({
      where: { user_id: req.user.id, status: 'completed' }
    });

    res.json({
      success: true,
      data: {
        repairs,
        summary: {
          pendingCount,
          inProgressCount,
          completedCount
        },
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

const getRepairStats = async (req, res, next) => {
  try {
    const { start_date = '', end_date = '' } = req.query;

    const whereClause = {};

    if (start_date || end_date) {
      whereClause.created_at = {};
      if (start_date) {
        whereClause.created_at[Op.gte] = new Date(start_date);
      }
      if (end_date) {
        whereClause.created_at[Op.lte] = new Date(end_date);
      }
    }

    const repairs = await Repair.findAll({
      where: whereClause,
      attributes: [
        'status',
        [fn('COUNT', col('id')), 'count']
      ],
      group: ['status']
    });

    const typeRepairs = await Repair.findAll({
      where: whereClause,
      attributes: [
        'repair_type',
        [fn('COUNT', col('id')), 'count']
      ],
      group: ['repair_type']
    });

    const totalRepairs = repairs.reduce((sum, r) => sum + parseInt(r.dataValues.count), 0);

    const avgRatingResult = await Repair.findOne({
      where: { ...whereClause, rating: { [Op.not]: null } },
      attributes: [
        [fn('AVG', col('rating')), 'avg_rating']
      ]
    });

    res.json({
      success: true,
      data: {
        summary: {
          totalRepairs,
          avgRating: avgRatingResult?.dataValues?.avg_rating ? parseFloat(avgRatingResult.dataValues.avg_rating).toFixed(2) : '0.00'
        },
        byStatus: repairs.map(r => ({
          status: r.status,
          count: parseInt(r.dataValues.count)
        })),
        byType: typeRepairs.map(r => ({
          type: r.repair_type,
          count: parseInt(r.dataValues.count)
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRepairs,
  getRepairById,
  createRepair,
  assignRepair,
  updateRepairStatus,
  submitReview,
  getMyRepairs,
  getRepairStats
};
