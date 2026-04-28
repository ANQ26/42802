const express = require('express');
const { body, param, query } = require('express-validator');
const buildingController = require('../controllers/buildingController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticateToken,
  buildingController.getBuildings
);

router.get(
  '/:id',
  authenticateToken,
  [
    param('id').isInt().withMessage('楼栋ID必须是整数')
  ],
  buildingController.getBuildingById
);

router.get(
  '/:id/stats',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    param('id').isInt().withMessage('楼栋ID必须是整数')
  ],
  buildingController.getBuildingStats
);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    body('building_no').notEmpty().withMessage('楼栋编号不能为空'),
    body('building_name').notEmpty().withMessage('楼栋名称不能为空'),
    body('building_type').optional().isIn(['male', 'female', 'mixed']).withMessage('楼栋类型无效'),
    body('floors').optional().isInt({ min: 1 }).withMessage('楼层数必须是正整数'),
    body('rooms_per_floor').optional().isInt({ min: 1 }).withMessage('每层房间数必须是正整数')
  ],
  buildingController.createBuilding
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    param('id').isInt().withMessage('楼栋ID必须是整数')
  ],
  buildingController.updateBuilding
);

router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('super_admin'),
  [
    param('id').isInt().withMessage('楼栋ID必须是整数')
  ],
  buildingController.deleteBuilding
);

module.exports = router;
