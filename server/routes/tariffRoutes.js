const express = require('express');
const { body, param } = require('express-validator');
const tariffController = require('../controllers/tariffController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticateToken,
  tariffController.getTariffs
);

router.get(
  '/active',
  authenticateToken,
  tariffController.getActiveTariffs
);

router.get(
  '/default/:tariff_type',
  authenticateToken,
  [
    param('tariff_type').isIn(['water', 'electric']).withMessage('收费类型无效')
  ],
  tariffController.getDefaultTariff
);

router.get(
  '/:id',
  authenticateToken,
  [
    param('id').isInt().withMessage('收费标准ID必须是整数')
  ],
  tariffController.getTariffById
);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    body('tariff_type').isIn(['water', 'electric']).withMessage('收费类型必须是water或electric'),
    body('tariff_name').notEmpty().withMessage('收费标准名称不能为空'),
    body('price').isFloat({ min: 0 }).withMessage('单价必须是正数')
  ],
  tariffController.createTariff
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    param('id').isInt().withMessage('收费标准ID必须是整数')
  ],
  tariffController.updateTariff
);

router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('super_admin'),
  [
    param('id').isInt().withMessage('收费标准ID必须是整数')
  ],
  tariffController.deleteTariff
);

module.exports = router;
