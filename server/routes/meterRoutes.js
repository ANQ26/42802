const express = require('express');
const { body, param } = require('express-validator');
const meterController = require('../controllers/meterController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticateToken,
  meterController.getMeters
);

router.get(
  '/:id',
  authenticateToken,
  [
    param('id').isInt().withMessage('表ID必须是整数')
  ],
  meterController.getMeterById
);

router.get(
  '/room/:room_id',
  authenticateToken,
  [
    param('room_id').isInt().withMessage('房间ID必须是整数')
  ],
  meterController.getMetersByRoom
);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    body('meter_no').notEmpty().withMessage('表编号不能为空'),
    body('meter_type').isIn(['water', 'electric']).withMessage('表类型必须是water或electric'),
    body('room_id').isInt().withMessage('房间ID必须是整数'),
    body('initial_reading').optional().isFloat({ min: 0 }).withMessage('初始读数必须是正数')
  ],
  meterController.createMeter
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    param('id').isInt().withMessage('表ID必须是整数')
  ],
  meterController.updateMeter
);

router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('super_admin'),
  [
    param('id').isInt().withMessage('表ID必须是整数')
  ],
  meterController.deleteMeter
);

module.exports = router;
