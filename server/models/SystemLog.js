const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const SystemLog = sequelize.define('SystemLog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  user_id: {
    type: DataTypes.INTEGER,
    comment: '操作用户ID'
  },
  username: {
    type: DataTypes.STRING(50),
    comment: '操作用户名'
  },
  role: {
    type: DataTypes.STRING(20),
    comment: '用户角色'
  },
  action: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '操作动作'
  },
  module: {
    type: DataTypes.STRING(50),
    comment: '所属模块'
  },
  target_id: {
    type: DataTypes.INTEGER,
    comment: '目标对象ID'
  },
  target_type: {
    type: DataTypes.STRING(50),
    comment: '目标对象类型'
  },
  ip_address: {
    type: DataTypes.STRING(50),
    comment: 'IP地址'
  },
  user_agent: {
    type: DataTypes.STRING(255),
    comment: '用户代理'
  },
  request_data: {
    type: DataTypes.JSON,
    comment: '请求数据'
  },
  response_data: {
    type: DataTypes.JSON,
    comment: '响应数据'
  },
  status: {
    type: DataTypes.ENUM('success', 'fail'),
    defaultValue: 'success',
    comment: '操作状态'
  },
  error_message: {
    type: DataTypes.TEXT,
    comment: '错误信息'
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'system_logs',
  timestamps: false,
  indexes: [
    {
      fields: ['user_id']
    },
    {
      fields: ['action']
    },
    {
      fields: ['module']
    },
    {
      fields: ['created_at']
    }
  ]
});

module.exports = SystemLog;
