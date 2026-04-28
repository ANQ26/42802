const express = require('express');
const { body, param } = require('express-validator');
const repairController = require('../controllers/repairController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticateToken,
  repairController.getRepairs
);

router.get(
  '/my',
  authenticateToken,
  repairController.getMyRepairs
);

router.get(
  '/stats',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  repairController.getRepairStats
);

router.get(
  '/:id',
  authenticateToken,
  [
    param('id').isInt().withMessage('报修工单ID必须是整数')
  ],
  repairController.getRepairById
);

router.post(
  '/',
  authenticateToken,
  [
    body('repair_type').isIn(['water', 'electric', 'other']).withMessage('报修类型无效'),
    body('title').notEmpty().withMessage('标题不能为空'),
    body('description').notEmpty().withMessage('描述不能为空')
  ],
  repairController.createRepair
);

router.put(
  '/:id/assign',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    param('id').isInt().withMessage('报修工单ID必须是整数'),
    body('assigned_to').isInt().withMessage('维修人员ID必须是整数')
  ],
  repairController.assignRepair
);

router.put(
  '/:id/status',
  authenticateToken,
  [
    param('id').isInt().withMessage('报修工单ID必须是整数'),
    body('status').isIn(['pending', 'assigned', 'in_progress', 'completed', 'cancelled']).withMessage('状态无效')
  ],
  repairController.updateRepairStatus
);

router.post(
  '/:id/review',
  authenticateToken,
  [
    param('id').isInt().withMessage('报修工单ID必须是整数'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('评分必须在1-5之间'),
    body('comment').optional().notEmpty().withMessage('评价内容不能为空')
  ],
  repairController.submitReview
);

module.exports = router;
