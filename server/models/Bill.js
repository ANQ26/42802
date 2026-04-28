const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Bill = sequelize.define('Bill', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  bill_no: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '账单编号'
  },
  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '房间ID'
  },
  user_id: {
    type: DataTypes.INTEGER,
    comment: '学生用户ID'
  },
  billing_cycle: {
    type: DataTypes.STRING(20),
    allowNull: false,
    comment: '计费周期'
  },
  water_usage: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '用水量'
  },
  water_charge: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '水费'
  },
  electric_usage: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '用电量'
  },
  electric_charge: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '电费'
  },
  total_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '总金额'
  },
  paid_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '已支付金额'
  },
  balance: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '余额（欠费为负）'
  },
  due_date: {
    type: DataTypes.DATE,
    comment: '截止日期'
  },
  status: {
    type: DataTypes.ENUM('unpaid', 'partial_paid', 'paid', 'overdue', 'waived'),
    defaultValue: 'unpaid',
    comment: '状态：未支付/部分支付/已支付/逾期/减免'
  },
  is_reminded: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否已提醒'
  },
  reminded_at: {
    type: DataTypes.DATE,
    comment: '提醒时间'
  },
  generated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    comment: '生成时间'
  },
  paid_at: {
    type: DataTypes.DATE,
    comment: '支付时间'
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
  tableName: 'bills',
  timestamps: false
});

module.exports = Bill;
