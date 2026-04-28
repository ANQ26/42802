const express = require('express');
const { body, param } = require('express-validator');
const usageController = require('../controllers/usageController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticateToken,
  usageController.getUsages
);

router.get(
  '/my',
  authenticateToken,
  usageController.getMyUsage
);

router.get(
  '/summary',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  usageController.getUsageSummary
);

router.get(
  '/:id',
  authenticateToken,
  [
    param('id').isInt().withMessage('用量记录ID必须是整数')
  ],
  usageController.getUsageById
);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    body('room_id').isInt().withMessage('房间ID必须是整数'),
    body('meter_id').isInt().withMessage('表ID必须是整数'),
    body('usage_type').isIn(['water', 'electric']).withMessage('用量类型无效'),
    body('start_reading').isFloat({ min: 0 }).withMessage('起始读数必须是正数'),
    body('end_reading').isFloat({ min: 0 }).withMessage('结束读数必须是正数')
  ],
  usageController.createUsage
);

router.post(
  '/batch',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  usageController.batchCreateUsage
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    param('id').isInt().withMessage('用量记录ID必须是整数')
  ],
  usageController.updateUsage
);

module.exports = router;
