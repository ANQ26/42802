const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Room = sequelize.define('Room', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  room_no: {
    type: DataTypes.STRING(20),
    unique: true,
    allowNull: false,
    comment: '房间编号'
  },
  building_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '所属楼栋ID'
  },
  floor: {
    type: DataTypes.INTEGER,
    comment: '楼层'
  },
  capacity: {
    type: DataTypes.INTEGER,
    defaultValue: 4,
    comment: '容纳人数'
  },
  current_occupancy: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '当前入住人数'
  },
  room_type: {
    type: DataTypes.ENUM('standard', 'deluxe', 'vip'),
    defaultValue: 'standard',
    comment: '房间类型：标准/豪华/VIP'
  },
  status: {
    type: DataTypes.ENUM('available', 'occupied', 'maintenance'),
    defaultValue: 'available',
    comment: '状态：可用/已入住/维护中'
  },
  water_meter_id: {
    type: DataTypes.INTEGER,
    comment: '水表ID'
  },
  electric_meter_id: {
    type: DataTypes.INTEGER,
    comment: '电表ID'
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
  tableName: 'rooms',
  timestamps: false
});

module.exports = Room;
