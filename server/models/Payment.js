const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Payment = sequelize.define('Payment', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  payment_no: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '支付编号'
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '用户ID'
  },
  bill_id: {
    type: DataTypes.INTEGER,
    comment: '账单ID（可选，也可能是充值）'
  },
  payment_type: {
    type: DataTypes.ENUM('bill_payment', 'recharge'),
    defaultValue: 'bill_payment',
    comment: '类型：账单支付/账户充值'
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment: '支付金额'
  },
  payment_method: {
    type: DataTypes.ENUM('alipay', 'wechat', 'bank', 'balance'),
    defaultValue: 'balance',
    comment: '支付方式：支付宝/微信/银行卡/余额'
  },
  transaction_id: {
    type: DataTypes.STRING(100),
    comment: '第三方交易号'
  },
  status: {
    type: DataTypes.ENUM('pending', 'success', 'failed', 'refunded'),
    defaultValue: 'pending',
    comment: '状态：处理中/成功/失败/已退款'
  },
  paid_at: {
    type: DataTypes.DATE,
    comment: '支付时间'
  },
  remark: {
    type: DataTypes.STRING(255),
    comment: '备注'
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'payments',
  timestamps: false
});

module.exports = Payment;
