const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Notification = sequelize.define('Notification', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false,
    comment: '标题'
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: '内容'
  },
  notification_type: {
    type: DataTypes.ENUM('notice', 'water_cut', 'power_cut', 'reminder', 'system'),
    defaultValue: 'notice',
    comment: '类型：公告/停水通知/停电通知/提醒/系统消息'
  },
  target_audience: {
    type: DataTypes.ENUM('all', 'students', 'admins', 'specific'),
    defaultValue: 'all',
    comment: '目标受众：全部/学生/管理员/特定'
  },
  specific_users: {
    type: DataTypes.JSON,
    comment: '特定用户ID数组'
  },
  specific_buildings: {
    type: DataTypes.JSON,
    comment: '特定楼栋ID数组'
  },
  publish_date: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    comment: '发布日期'
  },
  expire_date: {
    type: DataTypes.DATE,
    comment: '过期日期'
  },
  is_important: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否重要'
  },
  is_top: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否置顶'
  },
  status: {
    type: DataTypes.ENUM('draft', 'published', 'archived'),
    defaultValue: 'draft',
    comment: '状态：草稿/已发布/已归档'
  },
  created_by: {
    type: DataTypes.INTEGER,
    comment: '创建人ID'
  },
  view_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '浏览次数'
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
  tableName: 'notifications',
  timestamps: false
});

module.exports = Notification;
