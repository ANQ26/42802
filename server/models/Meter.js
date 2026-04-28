const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Meter = sequelize.define('Meter', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  meter_no: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '表编号'
  },
  meter_type: {
    type: DataTypes.ENUM('water', 'electric'),
    allowNull: false,
    comment: '类型：水表/电表'
  },
  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '所属房间ID'
  },
  initial_reading: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '初始读数'
  },
  current_reading: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '当前读数'
  },
  install_date: {
    type: DataTypes.DATE,
    comment: '安装日期'
  },
  last_check_date: {
    type: DataTypes.DATE,
    comment: '最后校验日期'
  },
  status: {
    type: DataTypes.ENUM('normal', 'faulty', 'maintenance'),
    defaultValue: 'normal',
    comment: '状态：正常/故障/维护中'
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
  tableName: 'meters',
  timestamps: false
});

module.exports = Meter;
