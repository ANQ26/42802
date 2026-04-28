const { validationResult } = require('express-validator');
const { User, Room, Building, SystemLog } = require('../models');
const { Op } = require('sequelize');

const getUsers = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      search = '', 
      role = '',
      status = '',
      building_id = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        { username: { [Op.like]: `%${search}%` } },
        { name: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } }
      ];
    }

    if (role) {
      whereClause.role = role;
    }

    if (status) {
      whereClause.status = status;
    }

    let roomWhere = {};
    if (building_id) {
      roomWhere.building_id = building_id;
    }

    const { count, rows: users } = await User.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Room,
          as: 'room',
          where: building_id ? roomWhere : undefined,
          required: building_id ? true : false,
          include: [
            {
              model: Building,
              as: 'building'
            }
          ]
        }
      ],
      attributes: { exclude: ['password'] },
      offset,
      limit,
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          total: count,
          page: parseInt(page),
          pageSize: limit,
          totalPages: Math.ceil(count / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Room,
          as: 'room',
          include: [
            {
              model: Building,
              as: 'building'
            }
          ]
        }
      ]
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

const createUser = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: '数据验证失败', 
        errors: errors.array() 
      });
    }

    const { 
      username, 
      password, 
      name, 
      role, 
      phone, 
      email, 
      gender,
      department,
      class_name,
      room_id 
    } = req.body;

    const existingUser = await User.findOne({ where: { username } });

    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: '用户名已存在' 
      });
    }

    const user = await User.create({
      username,
      password,
      name,
      role: role || 'student',
      phone,
      email,
      gender,
      department,
      class_name,
      room_id
    });

    if (room_id) {
      const room = await Room.findByPk(room_id);
      if (room) {
        room.current_occupancy += 1;
        await room.save();
      }
    }

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '创建用户',
      module: '用户管理',
      target_id: user.id,
      target_type: 'User',
      status: 'success',
      ip_address: req.ip,
      request_data: { username, name, role }
    });

    res.status(201).json({
      success: true,
      message: '用户创建成功',
      data: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: '数据验证失败', 
        errors: errors.array() 
      });
    }

    const { id } = req.params;
    const { 
      name, 
      phone, 
      email, 
      gender,
      department,
      class_name,
      room_id,
      status,
      role 
    } = req.body;

    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: '用户不存在' 
      });
    }

    if (room_id && user.room_id !== room_id) {
      if (user.room_id) {
        const oldRoom = await Room.findByPk(user.room_id);
        if (oldRoom) {
          oldRoom.current_occupancy = Math.max(0, oldRoom.current_occupancy - 1);
          await oldRoom.save();
        }
      }

      const newRoom = await Room.findByPk(room_id);
      if (newRoom) {
        newRoom.current_occupancy += 1;
        await newRoom.save();
      }
    }

    user.name = name || user.name;
    user.phone = phone !== undefined ? phone : user.phone;
    user.email = email !== undefined ? email : user.email;
    user.gender = gender || user.gender;
    user.department = department !== undefined ? department : user.department;
    user.class_name = class_name !== undefined ? class_name : user.class_name;
    user.room_id = room_id !== undefined ? room_id : user.room_id;
    user.status = status || user.status;
    user.role = role || user.role;
    user.updated_at = new Date();

    await user.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '更新用户',
      module: '用户管理',
      target_id: user.id,
      target_type: 'User',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '用户更新成功',
      data: {
        id: user.id,
        username: user.username,
        name: user.name
      }
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: '数据验证失败', 
        errors: errors.array() 
      });
    }

    const { name, phone, email, gender } = req.body;
    const user = await User.findByPk(req.user.id);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: '用户不存在' 
      });
    }

    user.name = name || user.name;
    user.phone = phone !== undefined ? phone : user.phone;
    user.email = email !== undefined ? email : user.email;
    user.gender = gender || user.gender;
    user.updated_at = new Date();

    await user.save();

    await SystemLog.create({
      user_id: user.id,
      username: user.username,
      role: user.role,
      action: '更新个人信息',
      module: '个人中心',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '个人信息更新成功',
      data: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        gender: user.gender
      }
    });
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ 
        success: false, 
        message: '不能删除自己的账户' 
      });
    }

    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: '用户不存在' 
      });
    }

    if (user.room_id) {
      const room = await Room.findByPk(user.room_id);
      if (room) {
        room.current_occupancy = Math.max(0, room.current_occupancy - 1);
        await room.save();
      }
    }

    await user.destroy();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '删除用户',
      module: '用户管理',
      target_id: id,
      target_type: 'User',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '用户删除成功'
    });
  } catch (error) {
    next(error);
  }
};

const getMyProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Room,
          as: 'room',
          include: [
            {
              model: Building,
              as: 'building'
            }
          ]
        }
      ]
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

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  updateProfile,
  deleteUser,
  getMyProfile
};
