const jwt = require('jsonwebtoken');
const { User } = require('../models');
require('dotenv').config();

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: '未提供认证令牌' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.userId);

    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: '用户不存在' 
      });
    }

    if (user.status !== 'active') {
      return res.status(401).json({ 
        success: false, 
        message: '账户已被禁用' 
      });
    }

    req.user = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      room_id: user.room_id
    };

    next();
  } catch (error) {
    console.error('认证错误:', error);
    return res.status(403).json({ 
      success: false, 
      message: '令牌无效或已过期' 
    });
  }
};

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        message: '没有权限访问此资源' 
      });
    }
    next();
  };
};

const authorizeSelfOrAdmin = (req, res, next) => {
  const { id } = req.params;
  const userId = parseInt(id);

  if (req.user.role === 'admin' || req.user.role === 'super_admin') {
    return next();
  }

  if (req.user.id === userId) {
    return next();
  }

  return res.status(403).json({ 
    success: false, 
    message: '没有权限访问此资源' 
  });
};

module.exports = {
  authenticateToken,
  authorizeRoles,
  authorizeSelfOrAdmin
};
