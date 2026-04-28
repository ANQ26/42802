const { 
  User, 
  Building, 
  Room, 
  Meter, 
  Usage, 
  Bill, 
  Payment, 
  Repair,
  Notification 
} = require('../models');
const { Op, fn, col, literal } = require('sequelize');

const getDashboardStats = async (req, res, next) => {
  try {
    const { period = 'monthly' } = req.query;

    const now = new Date();
    let startDate, endDate;

    if (period === 'weekly') {
      startDate = new Date(now.setDate(now.getDate() - 7));
    } else if (period === 'yearly') {
      startDate = new Date(now.setFullYear(now.getFullYear() - 1));
    } else {
      startDate = new Date(now.setMonth(now.getMonth() - 1));
    }

    endDate = new Date();

    const totalUsers = await User.count();
    const activeUsers = await User.count({ where: { status: 'active' } });
    const studentUsers = await User.count({ where: { role: 'student' } });
    const adminUsers = await User.count({ where: { role: { [Op.in]: ['admin', 'super_admin'] } } });

    const totalBuildings = await Building.count();
    const totalRooms = await Room.count();
    const occupiedRooms = await Room.count({ where: { status: 'occupied' } });
    const availableRooms = await Room.count({ where: { status: 'available' } });
    const totalMeters = await Meter.count();

    const periodWhere = {
      created_at: {
        [Op.gte]: startDate,
        [Op.lte]: endDate
      }
    };

    const waterUsages = await Usage.sum('usage_amount', {
      where: {
        ...periodWhere,
        usage_type: 'water'
      }
    });

    const electricUsages = await Usage.sum('usage_amount', {
      where: {
        ...periodWhere,
        usage_type: 'electric'
      }
    });

    const abnormalUsages = await Usage.count({
      where: {
        ...periodWhere,
        is_abnormal: true
      }
    });

    const totalBills = await Bill.count({ where: periodWhere });
    const paidBills = await Bill.count({
      where: {
        ...periodWhere,
        status: 'paid'
      }
    });
    const unpaidBills = await Bill.count({
      where: {
        ...periodWhere,
        status: { [Op.in]: ['unpaid', 'partial_paid', 'overdue'] }
      }
    });

    const totalBillAmount = await Bill.sum('total_amount', { where: periodWhere });
    const totalPaidAmount = await Bill.sum('paid_amount', { where: periodWhere });

    const totalPayments = await Payment.count({
      where: {
        ...periodWhere,
        status: 'success'
      }
    });
    const totalPaymentAmount = await Payment.sum('amount', {
      where: {
        ...periodWhere,
        status: 'success'
      }
    });

    const totalRepairs = await Repair.count({ where: periodWhere });
    const pendingRepairs = await Repair.count({
      where: {
        ...periodWhere,
        status: 'pending'
      }
    });
    const completedRepairs = await Repair.count({
      where: {
        ...periodWhere,
        status: 'completed'
      }
    });

    const totalNotifications = await Notification.count({
      where: {
        ...periodWhere,
        status: 'published'
      }
    });

    res.json({
      success: true,
      data: {
        period,
        summary: {
          users: {
            total: totalUsers,
            active: activeUsers,
            students: studentUsers,
            admins: adminUsers
          },
          campus: {
            totalBuildings,
            totalRooms,
            occupiedRooms,
            availableRooms,
            occupancyRate: totalRooms > 0 ? ((occupiedRooms / totalRooms) * 100).toFixed(2) : '0.00',
            totalMeters
          },
          usage: {
            waterUsages: parseFloat(waterUsages) || 0,
            electricUsages: parseFloat(electricUsages) || 0,
            abnormalUsages
          },
          billing: {
            totalBills,
            paidBills,
            unpaidBills,
            totalBillAmount: parseFloat(totalBillAmount) || 0,
            totalPaidAmount: parseFloat(totalPaidAmount) || 0,
            collectionRate: totalBillAmount > 0 ? ((totalPaidAmount / totalBillAmount) * 100).toFixed(2) : '0.00'
          },
          payments: {
            totalPayments,
            totalPaymentAmount: parseFloat(totalPaymentAmount) || 0
          },
          repairs: {
            totalRepairs,
            pendingRepairs,
            completedRepairs
          },
          notifications: {
            totalNotifications
          }
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const getUsageTrends = async (req, res, next) => {
  try {
    const { start_date, end_date, type = 'monthly' } = req.query;

    let groupByFormat;
    if (type === 'daily') {
      groupByFormat = '%Y-%m-%d';
    } else if (type === 'yearly') {
      groupByFormat = '%Y';
    } else {
      groupByFormat = '%Y-%m';
    }

    const whereClause = {};
    if (start_date && end_date) {
      whereClause.usage_date = {
        [Op.gte]: new Date(start_date),
        [Op.lte]: new Date(end_date)
      };
    }

    const waterTrends = await Usage.findAll({
      where: { ...whereClause, usage_type: 'water' },
      attributes: [
        [fn('DATE_FORMAT', col('usage_date'), groupByFormat), 'period'],
        [fn('SUM', col('usage_amount')), 'total_usage']
      ],
      group: ['period'],
      order: [['period', 'ASC']]
    });

    const electricTrends = await Usage.findAll({
      where: { ...whereClause, usage_type: 'electric' },
      attributes: [
        [fn('DATE_FORMAT', col('usage_date'), groupByFormat), 'period'],
        [fn('SUM', col('usage_amount')), 'total_usage']
      ],
      group: ['period'],
      order: [['period', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        type,
        waterTrends: waterTrends.map(t => ({
          period: t.dataValues.period,
          totalUsage: parseFloat(t.dataValues.total_usage)
        })),
        electricTrends: electricTrends.map(t => ({
          period: t.dataValues.period,
          totalUsage: parseFloat(t.dataValues.total_usage)
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

const getBuildingUsageRanking = async (req, res, next) => {
  try {
    const { start_date, end_date, limit = 10, usage_type = 'both' } = req.query;

    const whereClause = {};
    if (start_date && end_date) {
      whereClause.usage_date = {
        [Op.gte]: new Date(start_date),
        [Op.lte]: new Date(end_date)
      };
    }

    if (usage_type !== 'both') {
      whereClause.usage_type = usage_type;
    }

    const buildingUsages = await Usage.findAll({
      where: whereClause,
      include: [
        {
          model: Room,
          as: 'room',
          include: [
            {
              model: Building,
              as: 'building',
              attributes: ['id', 'building_no', 'building_name']
            }
          ]
        }
      ],
      attributes: [
        'usage_type',
        [fn('SUM', col('usage_amount')), 'total_usage']
      ],
      group: ['room.building.id', 'usage_type'],
      order: [[fn('SUM', col('usage_amount')), 'DESC']],
      limit: parseInt(limit)
    });

    const buildingMap = {};
    buildingUsages.forEach(u => {
      const buildingId = u.room?.building?.id;
      const buildingName = u.room?.building?.building_name;
      const buildingNo = u.room?.building?.building_no;

      if (!buildingMap[buildingId]) {
        buildingMap[buildingId] = {
          buildingId,
          buildingName,
          buildingNo,
          waterUsage: 0,
          electricUsage: 0,
          totalUsage: 0
        };
      }

      const usage = parseFloat(u.dataValues.total_usage) || 0;
      if (u.usage_type === 'water') {
        buildingMap[buildingId].waterUsage = usage;
      } else {
        buildingMap[buildingId].electricUsage = usage;
      }
      buildingMap[buildingId].totalUsage += usage;
    });

    const rankings = Object.values(buildingMap)
      .filter(b => b.buildingId)
      .sort((a, b) => b.totalUsage - a.totalUsage);

    res.json({
      success: true,
      data: {
        usage_type,
        rankings
      }
    });
  } catch (error) {
    next(error);
  }
};

const getFinancialStats = async (req, res, next) => {
  try {
    const { start_date, end_date, group_by = 'month' } = req.query;

    const whereClause = {};
    if (start_date && end_date) {
      whereClause.created_at = {
        [Op.gte]: new Date(start_date),
        [Op.lte]: new Date(end_date)
      };
    }

    const groupByFormat = group_by === 'year' ? '%Y' : '%Y-%m';

    const billStats = await Bill.findAll({
      where: whereClause,
      attributes: [
        [fn('DATE_FORMAT', col('generated_at'), groupByFormat), 'period'],
        [fn('COUNT', col('id')), 'count'],
        [fn('SUM', col('total_amount')), 'total_amount'],
        [fn('SUM', col('paid_amount')), 'paid_amount']
      ],
      group: ['period'],
      order: [['period', 'ASC']]
    });

    const paymentStats = await Payment.findAll({
      where: {
        ...whereClause,
        status: 'success'
      },
      attributes: [
        [fn('DATE_FORMAT', col('created_at'), groupByFormat), 'period'],
        'payment_type',
        [fn('COUNT', col('id')), 'count'],
        [fn('SUM', col('amount')), 'total_amount']
      ],
      group: ['period', 'payment_type'],
      order: [['period', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        billStats: billStats.map(s => ({
          period: s.dataValues.period,
          count: parseInt(s.dataValues.count),
          totalAmount: parseFloat(s.dataValues.total_amount),
          paidAmount: parseFloat(s.dataValues.paid_amount)
        })),
        paymentStats: paymentStats.map(s => ({
          period: s.dataValues.period,
          paymentType: s.dataValues.payment_type,
          count: parseInt(s.dataValues.count),
          totalAmount: parseFloat(s.dataValues.total_amount)
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

const getAbnormalUsages = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 20,
      start_date = '',
      end_date = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {
      is_abnormal: true
    };

    if (start_date || end_date) {
      whereClause.usage_date = {};
      if (start_date) {
        whereClause.usage_date[Op.gte] = new Date(start_date);
      }
      if (end_date) {
        whereClause.usage_date[Op.lte] = new Date(end_date);
      }
    }

    const { count, rows: abnormalUsages } = await Usage.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Room,
          as: 'room',
          include: [
            {
              model: Building,
              as: 'building'
            }
          ]
        },
        {
          model: Meter,
          as: 'meter'
        }
      ],
      offset,
      limit,
      order: [['usage_date', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        abnormalUsages,
        pagination: {
          total: count,
          page: parseInt(page),
          pageSize: limit,
          totalPages: Math.ceil(count / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getUsageTrends,
  getBuildingUsageRanking,
  getFinancialStats,
  getAbnormalUsages
};
