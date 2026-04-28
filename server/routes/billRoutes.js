const express = require('express');
const { body, param } = require('express-validator');
const billController = require('../controllers/billController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticateToken,
  billController.getBills
);

router.get(
  '/my',
  authenticateToken,
  billController.getMyBills
);

router.get(
  '/stats',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  billController.getBillStats
);

router.get(
  '/:id',
  authenticateToken,
  [
    param('id').isInt().withMessage('账单ID必须是整数')
  ],
  billController.getBillById
);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    body('room_id').isInt().withMessage('房间ID必须是整数'),
    body('billing_cycle').notEmpty().withMessage('计费周期不能为空'),
    body('total_amount').isFloat({ min: 0 }).withMessage('总金额必须是正数')
  ],
  billController.createBill
);

router.post(
  '/batch-generate',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    body('billing_cycle').notEmpty().withMessage('计费周期不能为空')
  ],
  billController.batchGenerateBills
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    param('id').isInt().withMessage('账单ID必须是整数')
  ],
  billController.updateBill
);

module.exports = router;
