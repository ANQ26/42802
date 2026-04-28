const { validationResult } = require('express-validator');
const { Building, Room, Meter, SystemLog } = require('../models');
const { Op } = require('sequelize');

const getBuildings = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      search = '',
      status = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        { building_no: { [Op.like]: `%${search}%` } },
        { building_name: { [Op.like]: `%${search}%` } }
      ];
    }

    if (status) {
      whereClause.status = status;
    }

    const { count, rows: buildings } = await Building.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Room,
          as: 'rooms',
          attributes: ['id']
        }
      ],
      offset,
      limit,
      order: [['building_no', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        buildings,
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

const getBuildingById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const building = await Building.findByPk(id, {
      include: [
        {
          model: Room,
          as: 'rooms',
          include: [
            {
              model: Meter,
              as: 'meters'
            }
          ]
        }
      ]
    });

    if (!building) {
      return res.status(404).json({ 
        success: false, 
        message: '楼栋不存在' 
      });
    }

    res.json({
      success: true,
      data: building
    });
  } catch (error) {
    next(error);
  }
};

const createBuilding = async (req, res, next) => {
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
      building_no, 
      building_name, 
      building_type, 
      floors,
      rooms_per_floor,
      description
    } = req.body;

    const existingBuilding = await Building.findOne({ 
      where: { 
        [Op.or]: [{ building_no }, { building_name }] 
      } 
    });

    if (existingBuilding) {
      return res.status(400).json({ 
        success: false, 
        message: '楼栋编号或名称已存在' 
      });
    }

    const building = await Building.create({
      building_no,
      building_name,
      building_type,
      floors,
      rooms_per_floor,
      description
    });

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '创建楼栋',
      module: '楼栋管理',
      target_id: building.id,
      target_type: 'Building',
      status: 'success',
      ip_address: req.ip,
      request_data: { building_no, building_name }
    });

    res.status(201).json({
      success: true,
      message: '楼栋创建成功',
      data: building
    });
  } catch (error) {
    next(error);
  }
};

const updateBuilding = async (req, res, next) => {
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
      building_name, 
      building_type, 
      floors,
      rooms_per_floor,
      description,
      status
    } = req.body;

    const building = await Building.findByPk(id);

    if (!building) {
      return res.status(404).json({ 
        success: false, 
        message: '楼栋不存在' 
      });
    }

    building.building_name = building_name || building.building_name;
    building.building_type = building_type || building.building_type;
    building.floors = floors !== undefined ? floors : building.floors;
    building.rooms_per_floor = rooms_per_floor !== undefined ? rooms_per_floor : building.rooms_per_floor;
    building.description = description !== undefined ? description : building.description;
    building.status = status || building.status;
    building.updated_at = new Date();

    await building.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '更新楼栋',
      module: '楼栋管理',
      target_id: building.id,
      target_type: 'Building',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '楼栋更新成功',
      data: building
    });
  } catch (error) {
    next(error);
  }
};

const deleteBuilding = async (req, res, next) => {
  try {
    const { id } = req.params;

    const building = await Building.findByPk(id, {
      include: [{ model: Room, as: 'rooms' }]
    });

    if (!building) {
      return res.status(404).json({ 
        success: false, 
        message: '楼栋不存在' 
      });
    }

    if (building.rooms && building.rooms.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: '该楼栋下还有房间，无法删除' 
      });
    }

    await building.destroy();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '删除楼栋',
      module: '楼栋管理',
      target_id: id,
      target_type: 'Building',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '楼栋删除成功'
    });
  } catch (error) {
    next(error);
  }
};

const getBuildingStats = async (req, res, next) => {
  try {
    const { id } = req.params;

    const building = await Building.findByPk(id, {
      include: [
        {
          model: Room,
          as: 'rooms',
          attributes: ['id', 'status', 'current_occupancy', 'capacity']
        }
      ]
    });

    if (!building) {
      return res.status(404).json({ 
        success: false, 
        message: '楼栋不存在' 
      });
    }

    const totalRooms = building.rooms.length;
    const occupiedRooms = building.rooms.filter(r => r.status === 'occupied').length;
    const availableRooms = building.rooms.filter(r => r.status === 'available').length;
    const maintenanceRooms = building.rooms.filter(r => r.status === 'maintenance').length;
    const totalOccupancy = building.rooms.reduce((sum, r) => sum + (r.current_occupancy || 0), 0);
    const totalCapacity = building.rooms.reduce((sum, r) => sum + (r.capacity || 0), 0);

    res.json({
      success: true,
      data: {
        building: {
          id: building.id,
          building_no: building.building_no,
          building_name: building.building_name
        },
        stats: {
          totalRooms,
          occupiedRooms,
          availableRooms,
          maintenanceRooms,
          totalOccupancy,
          totalCapacity,
          occupancyRate: totalCapacity > 0 ? ((totalOccupancy / totalCapacity) * 100).toFixed(2) : '0.00'
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBuildings,
  getBuildingById,
  createBuilding,
  updateBuilding,
  deleteBuilding,
  getBuildingStats
};
