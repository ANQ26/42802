const express = require('express');
const { body, param } = require('express-validator');
const roomController = require('../controllers/roomController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticateToken,
  roomController.getRooms
);

router.get(
  '/available',
  authenticateToken,
  roomController.getAvailableRooms
);

router.get(
  '/:id',
  authenticateToken,
  [
    param('id').isInt().withMessage('房间ID必须是整数')
  ],
  roomController.getRoomById
);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    body('room_no').notEmpty().withMessage('房间编号不能为空'),
    body('building_id').isInt().withMessage('楼栋ID必须是整数'),
    body('floor').isInt({ min: 1 }).withMessage('楼层必须是正整数'),
    body('capacity').optional().isInt({ min: 1 }).withMessage('容量必须是正整数'),
    body('room_type').optional().isIn(['standard', 'deluxe', 'vip']).withMessage('房间类型无效')
  ],
  roomController.createRoom
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    param('id').isInt().withMessage('房间ID必须是整数')
  ],
  roomController.updateRoom
);

router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('super_admin'),
  [
    param('id').isInt().withMessage('房间ID必须是整数')
  ],
  roomController.deleteRoom
);

module.exports = router;
