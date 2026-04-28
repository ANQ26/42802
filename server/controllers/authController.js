const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { User, SystemLog } = require('../models');
require('dotenv').config();

const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: '数据验证失败', 
        errors: errors.array() 
      });
    }

    const { username, password } = req.body;

    const user = await User.findOne({ where: { username } });

    if (!user) {
      await SystemLog.create({
        username,
        action: '登录',
        module: '认证',
        status: 'fail',
        error_message: '用户不存在',
        ip_address: req.ip
      });

      return res.status(401).json({ 
        success: false, 
        message: '用户名或密码错误' 
      });
    }

    if (user.status !== 'active') {
      await SystemLog.create({
        user_id: user.id,
        username: user.username,
        role: user.role,
        action: '登录',
        module: '认证',
        status: 'fail',
        error_message: '账户已禁用',
        ip_address: req.ip
      });

      return res.status(401).json({ 
        success: false, 
        message: '账户已被禁用，请联系管理员' 
      });
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      await SystemLog.create({
        user_id: user.id,
        username: user.username,
        role: user.role,
        action: '登录',
        module: '认证',
        status: 'fail',
        error_message: '密码错误',
        ip_address: req.ip
      });

      return res.status(401).json({ 
        success: false, 
        message: '用户名或密码错误' 
      });
    }

    const token = jwt.sign(
      { userId: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    user.last_login_at = new Date();
    await user.save();

    await SystemLog.create({
      user_id: user.id,
      username: user.username,
      role: user.role,
      action: '登录',
      module: '认证',
      status: 'success',
      ip_address: req.ip,
      user_agent: req.headers['user-agent']
    });

    res.json({
      success: true,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
          phone: user.phone,
          email: user.email,
          department: user.department,
          class_name: user.class_name,
          room_id: user.room_id,
          balance: user.balance
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    if (req.user) {
      await SystemLog.create({
        user_id: req.user.id,
        username: req.user.username,
        role: req.user.role,
        action: '登出',
        module: '认证',
        status: 'success',
        ip_address: req.ip
      });
    }

    res.json({
      success: true,
      message: '登出成功'
    });
  } catch (error) {
    next(error);
  }
};

const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] }
    });

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: '用户不存在' 
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: '数据验证失败', 
        errors: errors.array() 
      });
    }

    const { oldPassword, newPassword } = req.body;
    const user = await User.findByPk(req.user.id);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: '用户不存在' 
      });
    }

    const isOldPasswordValid = await user.comparePassword(oldPassword);

    if (!isOldPasswordValid) {
      return res.status(400).json({ 
        success: false, 
        message: '原密码错误' 
      });
    }

    user.password = newPassword;
    await user.save();

    await SystemLog.create({
      user_id: user.id,
      username: user.username,
      role: user.role,
      action: '修改密码',
      module: '用户',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '密码修改成功'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  logout,
  getCurrentUser,
  changePassword
};
