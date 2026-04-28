const express = require('express');
const { body, param } = require('express-validator');
const notificationController = require('../controllers/notificationController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticateToken,
  notificationController.getNotifications
);

router.get(
  '/my',
  authenticateToken,
  notificationController.getMyNotifications
);

router.get(
  '/:id',
  authenticateToken,
  [
    param('id').isInt().withMessage('通知ID必须是整数')
  ],
  notificationController.getNotificationById
);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    body('title').notEmpty().withMessage('标题不能为空'),
    body('content').notEmpty().withMessage('内容不能为空'),
    body('notification_type').optional().isIn(['notice', 'water_cut', 'power_cut', 'reminder', 'system']).withMessage('通知类型无效'),
    body('target_audience').optional().isIn(['all', 'students', 'admins', 'specific']).withMessage('目标受众无效'),
    body('status').optional().isIn(['draft', 'published', 'archived']).withMessage('状态无效')
  ],
  notificationController.createNotification
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    param('id').isInt().withMessage('通知ID必须是整数')
  ],
  notificationController.updateNotification
);

router.put(
  '/:id/publish',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    param('id').isInt().withMessage('通知ID必须是整数')
  ],
  notificationController.publishNotification
);

router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('super_admin'),
  [
    param('id').isInt().withMessage('通知ID必须是整数')
  ],
  notificationController.deleteNotification
);

module.exports = router;
