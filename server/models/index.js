const { sequelize } = require('../config/database');

const User = require('./User');
const Building = require('./Building');
const Room = require('./Room');
const Meter = require('./Meter');
const Usage = require('./Usage');
const Tariff = require('./Tariff');
const Bill = require('./Bill');
const Payment = require('./Payment');
const Repair = require('./Repair');
const Notification = require('./Notification');
const SystemLog = require('./SystemLog');

Building.hasMany(Room, { foreignKey: 'building_id', as: 'rooms' });
Room.belongsTo(Building, { foreignKey: 'building_id', as: 'building' });

Room.hasMany(Meter, { foreignKey: 'room_id', as: 'meters' });
Meter.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

Room.hasMany(Usage, { foreignKey: 'room_id', as: 'usages' });
Usage.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

Meter.hasMany(Usage, { foreignKey: 'meter_id', as: 'usages' });
Usage.belongsTo(Meter, { foreignKey: 'meter_id', as: 'meter' });

Room.hasMany(User, { foreignKey: 'room_id', as: 'occupants' });
User.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

Room.hasMany(Bill, { foreignKey: 'room_id', as: 'bills' });
Bill.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

User.hasMany(Bill, { foreignKey: 'user_id', as: 'bills' });
Bill.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Payment, { foreignKey: 'user_id', as: 'payments' });
Payment.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Bill.hasMany(Payment, { foreignKey: 'bill_id', as: 'payments' });
Payment.belongsTo(Bill, { foreignKey: 'bill_id', as: 'bill' });

User.hasMany(Repair, { foreignKey: 'user_id', as: 'repairs' });
Repair.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Room.hasMany(Repair, { foreignKey: 'room_id', as: 'repairs' });
Repair.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

User.hasMany(Repair, { foreignKey: 'assigned_to', as: 'assigned_repairs' });
Repair.belongsTo(User, { foreignKey: 'assigned_to', as: 'assigned_user' });

User.hasMany(Notification, { foreignKey: 'created_by', as: 'created_notifications' });
Notification.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

User.hasMany(SystemLog, { foreignKey: 'user_id', as: 'logs' });
SystemLog.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

module.exports = {
  sequelize,
  User,
  Building,
  Room,
  Meter,
  Usage,
  Tariff,
  Bill,
  Payment,
  Repair,
  Notification,
  SystemLog
};
