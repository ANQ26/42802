const express = require('express');
const statsController = require('../controllers/statsController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/dashboard',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  statsController.getDashboardStats
);

router.get(
  '/usage-trends',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  statsController.getUsageTrends
);

router.get(
  '/building-ranking',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  statsController.getBuildingUsageRanking
);

router.get(
  '/financial',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  statsController.getFinancialStats
);

router.get(
  '/abnormal-usages',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  statsController.getAbnormalUsages
);

module.exports = router;
