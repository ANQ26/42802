const { validationResult } = require('express-validator');
const { Bill, Room, Building, User, Usage, Tariff, Payment, SystemLog } = require('../models');
const { Op, fn, col } = require('sequelize');

const generateBillNo = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `BILL${year}${month}${random}`;
};

const getBills = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      search = '',
      billing_cycle = '',
      status = '',
      building_id = '',
      room_id = '',
      user_id = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {};

    if (search) {
      whereClause.bill_no = { [Op.like]: `%${search}%` };
    }

    if (billing_cycle) {
      whereClause.billing_cycle = billing_cycle;
    }

    if (status) {
      whereClause.status = status;
    }

    if (user_id) {
      whereClause.user_id = user_id;
    }

    let roomInclude = {
      model: Room,
      as: 'room',
      include: [
        {
          model: Building,
          as: 'building'
        }
      ]
    };

    if (room_id) {
      roomInclude.where = { id: room_id };
    }

    if (building_id) {
      roomInclude.where = { ...roomInclude.where, building_id };
    }

    const { count, rows: bills } = await Bill.findAndCountAll({
      where: whereClause,
      include: [
        roomInclude,
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'name', 'phone']
        }
      ],
      offset,
      limit,
      order: [['generated_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        bills,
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

const getBillById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const bill = await Bill.findByPk(id, {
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
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'name', 'phone']
        },
        {
          model: Payment,
          as: 'payments'
        }
      ]
    });

    if (!bill) {
      return res.status(404).json({ 
        success: false, 
        message: '账单不存在' 
      });
    }

    res.json({
      success: true,
      data: bill
    });
  } catch (error) {
    next(error);
  }
};

const createBill = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: '数据验证失败', 
        errors: errors.array() 
      });
    }

    const { 
      room_id, 
      billing_cycle, 
      water_usage,
      water_charge,
      electric_usage,
      electric_charge,
      due_date
    } = req.body;

    const room = await Room.findByPk(room_id);
    if (!room) {
      return res.status(400).json({ 
        success: false, 
        message: '房间不存在' 
      });
    }

    const user = await User.findOne({ where: { room_id } });

    const total_amount = parseFloat(water_charge) + parseFloat(electric_charge);

    const bill = await Bill.create({
      bill_no: generateBillNo(),
      room_id,
      user_id: user?.id,
      billing_cycle,
      water_usage: water_usage || 0,
      water_charge: water_charge || 0,
      electric_usage: electric_usage || 0,
      electric_charge: electric_charge || 0,
      total_amount,
      paid_amount: 0,
      balance: -total_amount,
      due_date,
      status: 'unpaid'
    });

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '创建账单',
      module: '账单管理',
      target_id: bill.id,
      target_type: 'Bill',
      status: 'success',
      ip_address: req.ip,
      request_data: { bill_no: bill.bill_no, total_amount }
    });

    res.status(201).json({
      success: true,
      message: '账单创建成功',
      data: bill
    });
  } catch (error) {
    next(error);
  }
};

const batchGenerateBills = async (req, res, next) => {
  try {
    const { billing_cycle, building_id } = req.body;

    if (!billing_cycle) {
      return res.status(400).json({ 
        success: false, 
        message: '请提供计费周期' 
      });
    }

    const waterTariff = await Tariff.findOne({
      where: { tariff_type: 'water', is_default: true, status: 'active' }
    });

    const electricTariff = await Tariff.findOne({
      where: { tariff_type: 'electric', is_default: true, status: 'active' }
    });

    let roomWhere = {};
    if (building_id) {
      roomWhere.building_id = building_id;
    }

    const rooms = await Room.findAll({
      where: roomWhere,
      include: [
        {
          model: Building,
          as: 'building'
        }
      ]
    });

    const createdBills = [];
    const errors = [];

    for (const room of rooms) {
      try {
        const waterUsages = await Usage.findAll({
          where: {
            room_id: room.id,
            usage_type: 'water',
            billing_cycle,
            is_billed: false
          }
        });

        const electricUsages = await Usage.findAll({
          where: {
            room_id: room.id,
            usage_type: 'electric',
            billing_cycle,
            is_billed: false
          }
        });

        const water_usage = waterUsages.reduce((sum, u) => sum + parseFloat(u.usage_amount), 0);
        const electric_usage = electricUsages.reduce((sum, u) => sum + parseFloat(u.usage_amount), 0);

        const water_charge = water_usage * (waterTariff?.price || 0);
        const electric_charge = electric_usage * (electricTariff?.price || 0);
        const total_amount = water_charge + electric_charge;

        if (water_usage > 0 || electric_usage > 0) {
          const user = await User.findOne({ where: { room_id: room.id } });

          const dueDate = new Date();
          dueDate.setDate(dueDate.getDate() + 15);

          const bill = await Bill.create({
            bill_no: generateBillNo(),
            room_id: room.id,
            user_id: user?.id,
            billing_cycle,
            water_usage,
            water_charge,
            electric_usage,
            electric_charge,
            total_amount,
            paid_amount: 0,
            balance: -total_amount,
            due_date: dueDate,
            status: 'unpaid'
          });

          for (const usage of waterUsages) {
            usage.is_billed = true;
            await usage.save();
          }

          for (const usage of electricUsages) {
            usage.is_billed = true;
            await usage.save();
          }

          createdBills.push(bill);
        }
      } catch (err) {
        errors.push({ room_id: room.id, error: err.message });
      }
    }

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '批量生成账单',
      module: '账单管理',
      status: 'success',
      ip_address: req.ip,
      request_data: { billing_cycle, count: createdBills.length }
    });

    res.status(201).json({
      success: true,
      message: `成功生成 ${createdBills.length} 条账单`,
      data: {
        created: createdBills.length,
        errors: errors.length > 0 ? errors : undefined
      }
    });
  } catch (error) {
    next(error);
  }
};

const updateBill = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: '数据验证失败', 
        errors: errors.array() 
      });
    }

    const { id } = req.params;
    const { status } = req.body;

    const bill = await Bill.findByPk(id);

    if (!bill) {
      return res.status(404).json({ 
        success: false, 
        message: '账单不存在' 
      });
    }

    bill.status = status || bill.status;
    bill.updated_at = new Date();

    await bill.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '更新账单',
      module: '账单管理',
      target_id: bill.id,
      target_type: 'Bill',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '账单更新成功',
      data: bill
    });
  } catch (error) {
    next(error);
  }
};

const getMyBills = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      billing_cycle = '',
      status = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const user = await User.findByPk(req.user.id);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: '用户不存在' 
      });
    }

    const whereClause = {};

    if (user.room_id) {
      whereClause.room_id = user.room_id;
    } else {
      whereClause.user_id = user.id;
    }

    if (billing_cycle) {
      whereClause.billing_cycle = billing_cycle;
    }

    if (status) {
      whereClause.status = status;
    }

    const { count, rows: bills } = await Bill.findAndCountAll({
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
        }
      ],
      offset,
      limit,
      order: [['generated_at', 'DESC']]
    });

    const totalUnpaid = await Bill.sum('balance', {
      where: { ...whereClause, status: { [Op.in]: ['unpaid', 'partial_paid', 'overdue'] } }
    });

    const unpaidCount = await Bill.count({
      where: { ...whereClause, status: { [Op.in]: ['unpaid', 'partial_paid', 'overdue'] } }
    });

    res.json({
      success: true,
      data: {
        bills,
        summary: {
          totalUnpaid: Math.abs(totalUnpaid || 0),
          unpaidCount
        },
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

const getBillStats = async (req, res, next) => {
  try {
    const { billing_cycle, building_id } = req.query;

    const whereClause = {};
    if (billing_cycle) {
      whereClause.billing_cycle = billing_cycle;
    }

    let roomInclude = {
      model: Room,
      as: 'room',
      attributes: ['id', 'building_id']
    };

    if (building_id) {
      roomInclude.where = { building_id };
    }

    const bills = await Bill.findAll({
      where: whereClause,
      include: [roomInclude],
      attributes: [
        'status',
        [fn('COUNT', col('id')), 'count'],
        [fn('SUM', col('total_amount')), 'total_amount'],
        [fn('SUM', col('paid_amount')), 'paid_amount'],
        [fn('SUM', col('balance')), 'balance']
      ],
      group: ['status']
    });

    const totalBills = bills.reduce((sum, b) => sum + parseInt(b.dataValues.count), 0);
    const totalAmount = bills.reduce((sum, b) => sum + parseFloat(b.dataValues.total_amount), 0);
    const totalPaid = bills.reduce((sum, b) => sum + parseFloat(b.dataValues.paid_amount), 0);
    const totalUnpaid = Math.abs(bills
      .filter(b => ['unpaid', 'partial_paid', 'overdue'].includes(b.status))
      .reduce((sum, b) => sum + parseFloat(b.dataValues.balance), 0));

    res.json({
      success: true,
      data: {
        summary: {
          totalBills,
          totalAmount,
          totalPaid,
          totalUnpaid,
          collectionRate: totalAmount > 0 ? ((totalPaid / totalAmount) * 100).toFixed(2) : '0.00'
        },
        byStatus: bills.map(b => ({
          status: b.status,
          count: parseInt(b.dataValues.count),
          totalAmount: parseFloat(b.dataValues.total_amount),
          paidAmount: parseFloat(b.dataValues.paid_amount)
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBills,
  getBillById,
  createBill,
  batchGenerateBills,
  updateBill,
  getMyBills,
  getBillStats
};
