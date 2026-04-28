const { validationResult } = require('express-validator');
const { Notification, User, SystemLog } = require('../models');
const { Op } = require('sequelize');

const getNotifications = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      search = '',
      notification_type = '',
      target_audience = '',
      status = '',
      is_important = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { content: { [Op.like]: `%${search}%` } }
      ];
    }

    if (notification_type) {
      whereClause.notification_type = notification_type;
    }

    if (target_audience) {
      whereClause.target_audience = target_audience;
    }

    if (status) {
      whereClause.status = status;
    }

    if (is_important !== '') {
      whereClause.is_important = is_important === 'true';
    }

    const { count, rows: notifications } = await Notification.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username', 'name']
        }
      ],
      offset,
      limit,
      order: [
        ['is_top', 'DESC'],
        ['publish_date', 'DESC']
      ]
    });

    res.json({
      success: true,
      data: {
        notifications,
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

const getNotificationById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findByPk(id, {
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username', 'name']
        }
      ]
    });

    if (!notification) {
      return res.status(404).json({ 
        success: false, 
        message: '通知不存在' 
      });
    }

    if (notification.status === 'published') {
      notification.view_count = (notification.view_count || 0) + 1;
      await notification.save();
    }

    res.json({
      success: true,
      data: notification
    });
  } catch (error) {
    next(error);
  }
};

const createNotification = async (req, res, next) => {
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
      title, 
      content, 
      notification_type,
      target_audience,
      specific_users,
      specific_buildings,
      publish_date,
      expire_date,
      is_important,
      is_top,
      status
    } = req.body;

    const notification = await Notification.create({
      title,
      content,
      notification_type: notification_type || 'notice',
      target_audience: target_audience || 'all',
      specific_users,
      specific_buildings,
      publish_date: publish_date || new Date(),
      expire_date,
      is_important: is_important || false,
      is_top: is_top || false,
      status: status || 'draft',
      created_by: req.user.id
    });

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '创建通知',
      module: '通知管理',
      target_id: notification.id,
      target_type: 'Notification',
      status: 'success',
      ip_address: req.ip,
      request_data: { title, notification_type }
    });

    res.status(201).json({
      success: true,
      message: '通知创建成功',
      data: notification
    });
  } catch (error) {
    next(error);
  }
};

const updateNotification = async (req, res, next) => {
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
      title, 
      content, 
      notification_type,
      target_audience,
      specific_users,
      specific_buildings,
      publish_date,
      expire_date,
      is_important,
      is_top,
      status
    } = req.body;

    const notification = await Notification.findByPk(id);

    if (!notification) {
      return res.status(404).json({ 
        success: false, 
        message: '通知不存在' 
      });
    }

    notification.title = title || notification.title;
    notification.content = content || notification.content;
    notification.notification_type = notification_type || notification.notification_type;
    notification.target_audience = target_audience || notification.target_audience;
    notification.specific_users = specific_users !== undefined ? specific_users : notification.specific_users;
    notification.specific_buildings = specific_buildings !== undefined ? specific_buildings : notification.specific_buildings;
    notification.publish_date = publish_date || notification.publish_date;
    notification.expire_date = expire_date !== undefined ? expire_date : notification.expire_date;
    notification.is_important = is_important !== undefined ? is_important : notification.is_important;
    notification.is_top = is_top !== undefined ? is_top : notification.is_top;
    notification.status = status || notification.status;
    notification.updated_at = new Date();

    await notification.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '更新通知',
      module: '通知管理',
      target_id: notification.id,
      target_type: 'Notification',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '通知更新成功',
      data: notification
    });
  } catch (error) {
    next(error);
  }
};

const deleteNotification = async (req, res, next) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findByPk(id);

    if (!notification) {
      return res.status(404).json({ 
        success: false, 
        message: '通知不存在' 
      });
    }

    await notification.destroy();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '删除通知',
      module: '通知管理',
      target_id: id,
      target_type: 'Notification',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '通知删除成功'
    });
  } catch (error) {
    next(error);
  }
};

const getMyNotifications = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      notification_type = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const user = await User.findByPk(req.user.id);

    const whereClause = {
      status: 'published',
      [Op.and]: [
        {
          [Op.or]: [
            { expire_date: null },
            { expire_date: { [Op.gte]: new Date() } }
          ]
        }
      ]
    };

    if (notification_type) {
      whereClause.notification_type = notification_type;
    }

    if (user.role === 'student') {
      whereClause[Op.and].push({
        [Op.or]: [
          { target_audience: 'all' },
          { target_audience: 'students' },
          { target_audience: 'specific', specific_users: { [Op.contains]: [user.id] } }
        ]
      });
    } else {
      whereClause[Op.and].push({
        [Op.or]: [
          { target_audience: 'all' },
          { target_audience: 'admins' },
          { target_audience: 'specific', specific_users: { [Op.contains]: [user.id] } }
        ]
      });
    }

    const { count, rows: notifications } = await Notification.findAndCountAll({
      where: whereClause,
      offset,
      limit,
      order: [
        ['is_top', 'DESC'],
        ['is_important', 'DESC'],
        ['publish_date', 'DESC']
      ]
    });

    const importantCount = await Notification.count({
      where: {
        ...whereClause,
        is_important: true
      }
    });

    res.json({
      success: true,
      data: {
        notifications,
        summary: {
          importantCount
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

const publishNotification = async (req, res, next) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findByPk(id);

    if (!notification) {
      return res.status(404).json({ 
        success: false, 
        message: '通知不存在' 
      });
    }

    notification.status = 'published';
    notification.publish_date = new Date();
    notification.updated_at = new Date();

    await notification.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '发布通知',
      module: '通知管理',
      target_id: notification.id,
      target_type: 'Notification',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '通知发布成功',
      data: notification
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  getNotificationById,
  createNotification,
  updateNotification,
  deleteNotification,
  getMyNotifications,
  publishNotification
};
