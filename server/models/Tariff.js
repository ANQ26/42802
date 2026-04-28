const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Tariff = sequelize.define('Tariff', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  tariff_type: {
    type: DataTypes.ENUM('water', 'electric'),
    allowNull: false,
    comment: '类型：水费/电费'
  },
  tariff_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '收费标准名称'
  },
  price: {
    type: DataTypes.DECIMAL(10, 4),
    allowNull: false,
    comment: '单价'
  },
  unit: {
    type: DataTypes.STRING(10),
    defaultValue: '元/吨 元/度',
    comment: '单位'
  },
  tier_start: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '阶梯起始量'
  },
  tier_end: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '阶梯结束量'
  },
  is_default: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否为默认标准'
  },
  effective_date: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    comment: '生效日期'
  },
  expire_date: {
    type: DataTypes.DATE,
    comment: '失效日期'
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive'),
    defaultValue: 'active',
    comment: '状态：启用/禁用'
  },
  description: {
    type: DataTypes.TEXT,
    comment: '描述'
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
  tableName: 'tariffs',
  timestamps: false
});

module.exports = Tariff;
