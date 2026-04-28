const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Repair = sequelize.define('Repair', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  repair_no: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '报修编号'
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '报修用户ID'
  },
  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '房间ID'
  },
  repair_type: {
    type: DataTypes.ENUM('water', 'electric', 'other'),
    allowNull: false,
    comment: '类型：水/电/其他'
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false,
    comment: '标题'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: '详细描述'
  },
  contact_phone: {
    type: DataTypes.STRING(20),
    comment: '联系电话'
  },
  images: {
    type: DataTypes.JSON,
    comment: '图片数组'
  },
  status: {
    type: DataTypes.ENUM('pending', 'assigned', 'in_progress', 'completed', 'cancelled'),
    defaultValue: 'pending',
    comment: '状态：待处理/已派单/维修中/已完成/已取消'
  },
  assigned_to: {
    type: DataTypes.INTEGER,
    comment: '派单给维修人员ID'
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
    defaultValue: 'medium',
    comment: '优先级：低/中/高/紧急'
  },
  estimated_time: {
    type: DataTypes.STRING(50),
    comment: '预计维修时间'
  },
  actual_start_time: {
    type: DataTypes.DATE,
    comment: '实际开始时间'
  },
  actual_end_time: {
    type: DataTypes.DATE,
    comment: '实际完成时间'
  },
  repair_remark: {
    type: DataTypes.TEXT,
    comment: '维修备注'
  },
  rating: {
    type: DataTypes.INTEGER,
    comment: '评分（1-5）'
  },
  comment: {
    type: DataTypes.TEXT,
    comment: '评价内容'
  },
  commented_at: {
    type: DataTypes.DATE,
    comment: '评价时间'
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
  tableName: 'repairs',
  timestamps: false
});

module.exports = Repair;
