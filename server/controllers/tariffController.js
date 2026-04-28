const { validationResult } = require('express-validator');
const { Tariff, SystemLog } = require('../models');
const { Op } = require('sequelize');

const getTariffs = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      tariff_type = '',
      status = ''
    } = req.query;

    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const whereClause = {};

    if (tariff_type) {
      whereClause.tariff_type = tariff_type;
    }

    if (status) {
      whereClause.status = status;
    }

    const { count, rows: tariffs } = await Tariff.findAndCountAll({
      where: whereClause,
      offset,
      limit,
      order: [
        ['tariff_type', 'ASC'],
        ['tier_start', 'ASC']
      ]
    });

    res.json({
      success: true,
      data: {
        tariffs,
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

const getTariffById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const tariff = await Tariff.findByPk(id);

    if (!tariff) {
      return res.status(404).json({ 
        success: false, 
        message: '收费标准不存在' 
      });
    }

    res.json({
      success: true,
      data: tariff
    });
  } catch (error) {
    next(error);
  }
};

const createTariff = async (req, res, next) => {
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
      tariff_type, 
      tariff_name, 
      price, 
      unit,
      tier_start,
      tier_end,
      is_default,
      effective_date,
      expire_date,
      description
    } = req.body;

    if (is_default) {
      await Tariff.update(
        { is_default: false },
        { where: { tariff_type, status: 'active' } }
      );
    }

    const tariff = await Tariff.create({
      tariff_type,
      tariff_name,
      price,
      unit: unit || (tariff_type === 'water' ? '元/吨' : '元/度'),
      tier_start: tier_start || 0,
      tier_end,
      is_default: is_default || false,
      effective_date: effective_date || new Date(),
      expire_date,
      description
    });

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '创建收费标准',
      module: '收费标准',
      target_id: tariff.id,
      target_type: 'Tariff',
      status: 'success',
      ip_address: req.ip,
      request_data: { tariff_type, tariff_name, price }
    });

    res.status(201).json({
      success: true,
      message: '收费标准创建成功',
      data: tariff
    });
  } catch (error) {
    next(error);
  }
};

const updateTariff = async (req, res, next) => {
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
      tariff_name, 
      price, 
      tier_start,
      tier_end,
      is_default,
      effective_date,
      expire_date,
      status,
      description
    } = req.body;

    const tariff = await Tariff.findByPk(id);

    if (!tariff) {
      return res.status(404).json({ 
        success: false, 
        message: '收费标准不存在' 
      });
    }

    if (is_default && !tariff.is_default) {
      await Tariff.update(
        { is_default: false },
        { where: { tariff_type: tariff.tariff_type, status: 'active' } }
      );
    }

    tariff.tariff_name = tariff_name || tariff.tariff_name;
    tariff.price = price !== undefined ? price : tariff.price;
    tariff.tier_start = tier_start !== undefined ? tier_start : tariff.tier_start;
    tariff.tier_end = tier_end !== undefined ? tier_end : tariff.tier_end;
    tariff.is_default = is_default !== undefined ? is_default : tariff.is_default;
    tariff.effective_date = effective_date || tariff.effective_date;
    tariff.expire_date = expire_date !== undefined ? expire_date : tariff.expire_date;
    tariff.status = status || tariff.status;
    tariff.description = description !== undefined ? description : tariff.description;
    tariff.updated_at = new Date();

    await tariff.save();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '更新收费标准',
      module: '收费标准',
      target_id: tariff.id,
      target_type: 'Tariff',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '收费标准更新成功',
      data: tariff
    });
  } catch (error) {
    next(error);
  }
};

const deleteTariff = async (req, res, next) => {
  try {
    const { id } = req.params;

    const tariff = await Tariff.findByPk(id);

    if (!tariff) {
      return res.status(404).json({ 
        success: false, 
        message: '收费标准不存在' 
      });
    }

    if (tariff.is_default) {
      return res.status(400).json({ 
        success: false, 
        message: '默认收费标准无法删除' 
      });
    }

    await tariff.destroy();

    await SystemLog.create({
      user_id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '删除收费标准',
      module: '收费标准',
      target_id: id,
      target_type: 'Tariff',
      status: 'success',
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: '收费标准删除成功'
    });
  } catch (error) {
    next(error);
  }
};

const getActiveTariffs = async (req, res, next) => {
  try {
    const { tariff_type = '' } = req.query;

    const whereClause = {
      status: 'active',
      [Op.or]: [
        { expire_date: null },
        { expire_date: { [Op.gte]: new Date() } }
      ]
    };

    if (tariff_type) {
      whereClause.tariff_type = tariff_type;
    }

    const tariffs = await Tariff.findAll({
      where: whereClause,
      order: [
        ['tariff_type', 'ASC'],
        ['is_default', 'DESC'],
        ['tier_start', 'ASC']
      ]
    });

    res.json({
      success: true,
      data: tariffs
    });
  } catch (error) {
    next(error);
  }
};

const getDefaultTariff = async (req, res, next) => {
  try {
    const { tariff_type } = req.params;

    const tariff = await Tariff.findOne({
      where: {
        tariff_type,
        is_default: true,
        status: 'active'
      }
    });

    if (!tariff) {
      return res.status(404).json({ 
        success: false, 
        message: '未找到默认收费标准' 
      });
    }

    res.json({
      success: true,
      data: tariff
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTariffs,
  getTariffById,
  createTariff,
  updateTariff,
  deleteTariff,
  getActiveTariffs,
  getDefaultTariff
};
