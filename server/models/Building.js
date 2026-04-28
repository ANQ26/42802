const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Building = sequelize.define('Building', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  building_no: {
    type: DataTypes.STRING(20),
    unique: true,
    allowNull: false,
    comment: '楼栋编号'
  },
  building_name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '楼栋名称'
  },
  building_type: {
    type: DataTypes.ENUM('male', 'female', 'mixed'),
    comment: '楼栋类型：男生楼/女生楼/混合楼'
  },
  floors: {
    type: DataTypes.INTEGER,
    comment: '楼层数'
  },
  rooms_per_floor: {
    type: DataTypes.INTEGER,
    comment: '每层房间数'
  },
  description: {
    type: DataTypes.TEXT,
    comment: '楼栋描述'
  },
  status: {
    type: DataTypes.ENUM('active', 'maintenance', 'inactive'),
    defaultValue: 'active',
    comment: '状态：使用中/维护中/停用'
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
  tableName: 'buildings',
  timestamps: false
});

module.exports = Building;
