const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Usage = sequelize.define('Usage', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '房间ID'
  },
  meter_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '表ID'
  },
  usage_type: {
    type: DataTypes.ENUM('water', 'electric'),
    allowNull: false,
    comment: '类型：水/电'
  },
  start_reading: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '起始读数'
  },
  end_reading: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '结束读数'
  },
  usage_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '使用量'
  },
  unit: {
    type: DataTypes.STRING(10),
    defaultValue: '吨/度',
    comment: '单位'
  },
  usage_date: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    comment: '记录日期'
  },
  billing_cycle: {
    type: DataTypes.STRING(20),
    comment: '计费周期（如：2024-01）'
  },
  is_billed: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否已计费'
  },
  is_abnormal: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否异常用量'
  },
  abnormal_reason: {
    type: DataTypes.STRING(255),
    comment: '异常原因'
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
  tableName: 'usages',
  timestamps: false
});

module.exports = Usage;
