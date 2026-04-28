const { validationResult } = require('express-validator');
const { Payment, Bill, User, SystemLog } = require('../models');
const { Op, fn, col } = require('sequelize');

const generatePaymentNo = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
  return `PAY${year}${month}${day}${random}`;
};

const getPayments = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      search = '',
      user_id = '',
      payment_type = '',
      payment_method = '',
      status = '',
      start_date = '',
      end_date = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {};

    if (search) {
      whereClause.payment_no = { [Op.like]: `%${search}%` };
    }

    if (user_id) {
      whereClause.user_id = user_id;
    }

    if (payment_type) {
      whereClause.payment_type = payment_type;
    }

    if (payment_method) {
      whereClause.payment_method = payment_method;
    }

    if (status) {
      whereClause.status = status;
    }

    if (start_date || end_date) {
      whereClause.created_at = {};
      if (start_date) {
        whereClause.created_at[Op.gte] = new Date(start_date);
      }
      if (end_date) {
        whereClause.created_at[Op.lte] = new Date(end_date);
      }
    }

    const { count, rows: payments } = await Payment.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'name', 'phone']
        },
        {
          model: Bill,
          as: 'bill',
          attributes: ['id', 'bill_no', 'total_amount', 'billing_cycle']
        }
      ],
      offset,
      limit,
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        payments,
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

const getPaymentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const payment = await Payment.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'name', 'phone']
        },
        {
          model: Bill,
          as: 'bill'
        }
      ]
    });

    if (!payment) {
      return res.status(404).json({ 
        success: false, 
        message: '支付记录不存在' 
      });
    }

    res.json({
      success: true,
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

const createPayment = async (req, res, next) => {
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
      bill_id, 
      amount, 
      payment_method,
      remark
    } = req.body;

    const bill = await Bill.findByPk(bill_id);

    if (!bill) {
      return res.status(400).json({ 
        success: false, 
        message: '账单不存在' 
      });
    }

    if (bill.status === 'paid') {
      return res.status(400).json({ 
        success: false, 
        message: '账单已支付' 
      });
    }

    const user = await User.findByPk(req.user.id);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: '用户不存在' 
      });
    }

    if (payment_method === 'balance') {
      if (parseFloat(user.balance) < parseFloat(amount)) {
        return res.status(400).json({ 
          success: false, 
          message: '账户余额不足' 
        });
      }
      user.balance = parseFloat(user.balance) - parseFloat(amount);
      await user.save();
    }

    const payment = await Payment.create({
      payment_no: generatePaymentNo(),
      user_id: req.user.id,
      bill_id,
      payment_type: 'bill_payment',
      amount,
      payment_method: payment_method || 'balance',
      status: 'success',
      paid_at: new Date(),
      remark
    });

    bill.paid_amount = parseFloat(bill.paid_amount) + parseFloat(amount);
    bill.balance = parseFloat(bill.balance) + parseFloat(amount);
    bill.updated_at = new Date();

    if (parseFloat(bill.balance) >= 0) {
      bill.status = 'paid';
      bill.paid_at = new Date();
    } else {
      bill.status = 'partial_paid';
    }

    await bill.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '支付账单',
      module: '支付管理',
      target_id: payment.id,
      target_type: 'Payment',
      status: 'success',
      ip_address: req.ip,
      request_data: { bill_id, amount, payment_method }
    });

    res.status(201).json({
      success: true,
      message: '支付成功',
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

const rechargeAccount = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: '数据验证失败', 
        errors: errors.array() 
      });
    }

    const { amount, payment_method } = req.body;

    if (parseFloat(amount) <= 0) {
      return res.status(400).json({ 
        success: false, 
        message: '充值金额必须大于0' 
      });
    }

    const user = await User.findByPk(req.user.id);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: '用户不存在' 
      });
    }

    const payment = await Payment.create({
      payment_no: generatePaymentNo(),
      user_id: req.user.id,
      payment_type: 'recharge',
      amount,
      payment_method: payment_method || 'alipay',
      status: 'success',
      paid_at: new Date()
    });

    user.balance = parseFloat(user.balance) + parseFloat(amount);
    await user.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '账户充值',
      module: '支付管理',
      target_id: payment.id,
      target_type: 'Payment',
      status: 'success',
      ip_address: req.ip,
      request_data: { amount }
    });

    res.status(201).json({
      success: true,
      message: '充值成功',
      data: {
        payment,
        newBalance: user.balance
      }
    });
  } catch (error) {
    next(error);
  }
};

const getMyPayments = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      payment_type = '',
      status = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {
      user_id: req.user.id
    };

    if (payment_type) {
      whereClause.payment_type = payment_type;
    }

    if (status) {
      whereClause.status = status;
    }

    const { count, rows: payments } = await Payment.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Bill,
          as: 'bill',
          attributes: ['id', 'bill_no', 'billing_cycle']
        }
      ],
      offset,
      limit,
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        payments,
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

const getPaymentStats = async (req, res, next) => {
  try {
    const { start_date = '', end_date = '' } = req.query;

    const whereClause = {
      status: 'success'
    };

    if (start_date || end_date) {
      whereClause.created_at = {};
      if (start_date) {
        whereClause.created_at[Op.gte] = new Date(start_date);
      }
      if (end_date) {
        whereClause.created_at[Op.lte] = new Date(end_date);
      }
    }

    const payments = await Payment.findAll({
      where: whereClause,
      attributes: [
        'payment_type',
        [fn('COUNT', col('id')), 'count'],
        [fn('SUM', col('amount')), 'total_amount']
      ],
      group: ['payment_type']
    });

    const totalPayments = payments.reduce((sum, p) => sum + parseInt(p.dataValues.count), 0);
    const totalAmount = payments.reduce((sum, p) => sum + parseFloat(p.dataValues.total_amount), 0);

    const rechargePayments = payments.find(p => p.payment_type === 'recharge');
    const billPayments = payments.find(p => p.payment_type === 'bill_payment');

    res.json({
      success: true,
      data: {
        summary: {
          totalPayments,
          totalAmount,
          totalRecharge: rechargePayments ? parseFloat(rechargePayments.dataValues.total_amount) : 0,
          totalBillPayment: billPayments ? parseFloat(billPayments.dataValues.total_amount) : 0
        },
        byType: payments.map(p => ({
          type: p.payment_type,
          count: parseInt(p.dataValues.count),
          totalAmount: parseFloat(p.dataValues.total_amount)
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPayments,
  getPaymentById,
  createPayment,
  rechargeAccount,
  getMyPayments,
  getPaymentStats
};
