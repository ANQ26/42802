const express = require('express');
const { param, query } = require('express-validator');
const systemLogController = require('../controllers/systemLogController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  systemLogController.getLogs
);

router.get(
  '/stats',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  systemLogController.getLogStats
);

router.get(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    param('id').isInt().withMessage('日志ID必须是整数')
  ],
  systemLogController.getLogById
);

router.delete(
  '/clean',
  authenticateToken,
  authorizeRoles('super_admin'),
  [
    query('days').optional().isInt({ min: 1 }).withMessage('天数必须是正整数')
  ],
  systemLogController.cleanOldLogs
);

module.exports = router;
