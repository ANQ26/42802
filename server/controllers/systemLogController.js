const { SystemLog, User } = require('../models');
const { Op, fn, col } = require('sequelize');

const getLogs = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 20, 
      search = '',
      user_id = '',
      action = '',
      module = '',
      status = '',
      start_date = '',
      end_date = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        { username: { [Op.like]: `%${search}%` } },
        { action: { [Op.like]: `%${search}%` } },
        { module: { [Op.like]: `%${search}%` } }
      ];
    }

    if (user_id) {
      whereClause.user_id = user_id;
    }

    if (action) {
      whereClause.action = action;
    }

    if (module) {
      whereClause.module = module;
    }

    if (status) {
      whereClause.status = status;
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

    const { count, rows: logs } = await SystemLog.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'name', 'role']
        }
      ],
      offset,
      limit,
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        logs,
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

const getLogById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const log = await SystemLog.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'name', 'role']
        }
      ]
    });

    if (!log) {
      return res.status(404).json({ 
        success: false, 
        message: '日志不存在' 
      });
    }

    res.json({
      success: true,
      data: log
    });
  } catch (error) {
    next(error);
  }
};

const getLogStats = async (req, res, next) => {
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

    const totalLogs = await SystemLog.count({ where: whereClause });

    const statusStats = await SystemLog.findAll({
      where: whereClause,
      attributes: [
        'status',
        [fn('COUNT', col('id')), 'count']
      ],
      group: ['status']
    });

    const moduleStats = await SystemLog.findAll({
      where: whereClause,
      attributes: [
        'module',
        [fn('COUNT', col('id')), 'count']
      ],
      group: ['module'],
      order: [[fn('COUNT', col('id')), 'DESC']],
      limit: 10
    });

    const actionStats = await SystemLog.findAll({
      where: whereClause,
      attributes: [
        'action',
        [fn('COUNT', col('id')), 'count']
      ],
      group: ['action'],
      order: [[fn('COUNT', col('id')), 'DESC']],
      limit: 10
    });

    const userStats = await SystemLog.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'name', 'role']
        }
      ],
      attributes: [
        'user_id',
        [fn('COUNT', col('SystemLog.id')), 'count']
      ],
      group: ['user_id'],
      order: [[fn('COUNT', col('SystemLog.id')), 'DESC']],
      limit: 10
    });

    res.json({
      success: true,
      data: {
        summary: {
          totalLogs,
          successCount: statusStats.find(s => s.status === 'success')?.dataValues?.count || 0,
          failCount: statusStats.find(s => s.status === 'fail')?.dataValues?.count || 0
        },
        byStatus: statusStats.map(s => ({
          status: s.status,
          count: parseInt(s.dataValues.count)
        })),
        byModule: moduleStats.map(s => ({
          module: s.module,
          count: parseInt(s.dataValues.count)
        })),
        byAction: actionStats.map(s => ({
          action: s.action,
          count: parseInt(s.dataValues.count)
        })),
        byUser: userStats.map(s => ({
          user_id: s.user_id,
          username: s.user?.username,
          name: s.user?.name,
          role: s.user?.role,
          count: parseInt(s.dataValues.count)
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

const cleanOldLogs = async (req, res, next) => {
  try {
    const { days = 90 } = req.query;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const deletedCount = await SystemLog.destroy({
      where: {
        created_at: {
          [Op.lt]: cutoffDate
        }
      }
    });

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '清理旧日志',
      module: '系统日志',
      status: 'success',
      ip_address: req.ip,
      request_data: { days, deletedCount }
    });

    res.json({
      success: true,
      message: `已清理 ${deletedCount} 条旧日志`,
      data: {
        deletedCount,
        cutoffDate
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLogs,
  getLogById,
  getLogStats,
  cleanOldLogs
};
