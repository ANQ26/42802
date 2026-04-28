const express = require('express');
const { body, param } = require('express-validator');
const paymentController = require('../controllers/paymentController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  paymentController.getPayments
);

router.get(
  '/my',
  authenticateToken,
  paymentController.getMyPayments
);

router.get(
  '/stats',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  paymentController.getPaymentStats
);

router.get(
  '/:id',
  authenticateToken,
  [
    param('id').isInt().withMessage('支付记录ID必须是整数')
  ],
  paymentController.getPaymentById
);

router.post(
  '/',
  authenticateToken,
  [
    body('bill_id').optional().isInt().withMessage('账单ID必须是整数'),
    body('amount').isFloat({ min: 0.01 }).withMessage('金额必须大于0'),
    body('payment_method').optional().isIn(['alipay', 'wechat', 'bank', 'balance']).withMessage('支付方式无效')
  ],
  paymentController.createPayment
);

router.post(
  '/recharge',
  authenticateToken,
  [
    body('amount').isFloat({ min: 0.01 }).withMessage('充值金额必须大于0'),
    body('payment_method').optional().isIn(['alipay', 'wechat', 'bank']).withMessage('支付方式无效')
  ],
  paymentController.rechargeAccount
);

module.exports = router;
