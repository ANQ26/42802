const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/database');
const { 
  User, 
  Building, 
  Room, 
  Meter, 
  Tariff,
  Notification
} = require('../models');

const initData = async () => {
  try {
    console.log('开始初始化数据...');

    await sequelize.sync({ alter: true });
    console.log('数据库模型同步完成');

    const hashedPassword = await bcrypt.hash('123456', 10);

    const [superAdmin, created1] = await User.findOrCreate({
      where: { username: 'admin001' },
      defaults: {
        username: 'admin001',
        password: hashedPassword,
        name: '超级管理员',
        role: 'super_admin',
        phone: '13800138000',
        email: 'admin@campus.com',
        gender: 'male',
        department: '后勤管理处',
        status: 'active'
      }
    });
    console.log(created1 ? '创建超级管理员: admin001' : '超级管理员已存在');

    const [admin, created2] = await User.findOrCreate({
      where: { username: 'admin002' },
      defaults: {
        username: 'admin002',
        password: hashedPassword,
        name: '管理员',
        role: 'admin',
        phone: '13800138001',
        email: 'admin2@campus.com',
        gender: 'male',
        department: '后勤管理处',
        status: 'active'
      }
    });
    console.log(created2 ? '创建管理员: admin002' : '管理员已存在');

    const buildings = [
      { building_no: 'B1', building_name: '1栋男生宿舍楼', building_type: 'male', floors: 6, rooms_per_floor: 20, description: '男生宿舍楼1栋' },
      { building_no: 'B2', building_name: '2栋男生宿舍楼', building_type: 'male', floors: 6, rooms_per_floor: 20, description: '男生宿舍楼2栋' },
      { building_no: 'G1', building_name: '1栋女生宿舍楼', building_type: 'female', floors: 6, rooms_per_floor: 20, description: '女生宿舍楼1栋' },
      { building_no: 'G2', building_name: '2栋女生宿舍楼', building_type: 'female', floors: 6, rooms_per_floor: 20, description: '女生宿舍楼2栋' }
    ];

    for (const b of buildings) {
      const [building, created] = await Building.findOrCreate({
        where: { building_no: b.building_no },
        defaults: b
      });
      console.log(created ? `创建楼栋: ${b.building_name}` : `楼栋已存在: ${b.building_name}`);
    }

    const allBuildings = await Building.findAll();
    
    for (const building of allBuildings) {
      for (let floor = 1; floor <= building.floors; floor++) {
        for (let roomNum = 1; roomNum <= building.rooms_per_floor; roomNum++) {
          const roomNo = `${building.building_no}-${String(floor).padStart(2, '0')}${String(roomNum).padStart(2, '0')}`;
          
          const [room, created] = await Room.findOrCreate({
            where: { room_no: roomNo },
            defaults: {
              room_no: roomNo,
              building_id: building.id,
              floor,
              capacity: 4,
              current_occupancy: 0,
              room_type: 'standard',
              status: 'available'
            }
          });

          if (created) {
            await Meter.findOrCreate({
              where: { meter_no: `W-${roomNo}` },
              defaults: {
                meter_no: `W-${roomNo}`,
                meter_type: 'water',
                room_id: room.id,
                initial_reading: 0,
                current_reading: 100 + Math.random() * 50,
                install_date: new Date('2023-01-01'),
                status: 'normal'
              }
            });

            await Meter.findOrCreate({
              where: { meter_no: `E-${roomNo}` },
              defaults: {
                meter_no: `E-${roomNo}`,
                meter_type: 'electric',
                room_id: room.id,
                initial_reading: 0,
                current_reading: 200 + Math.random() * 100,
                install_date: new Date('2023-01-01'),
                status: 'normal'
              }
            });
          }
        }
      }
      console.log(`完成楼栋 ${building.building_name} 的房间和电表初始化`);
    }

    const [waterTariff1, createdWT1] = await Tariff.findOrCreate({
      where: { tariff_type: 'water', tier_start: 0 },
      defaults: {
        tariff_type: 'water',
        tariff_name: '基础水费（第一阶梯）',
        price: 3.50,
        unit: '元/吨',
        tier_start: 0,
        tier_end: 50,
        is_default: true,
        effective_date: new Date('2023-01-01'),
        status: 'active',
        description: '月用水量0-50吨，3.50元/吨'
      }
    });
    console.log(createdWT1 ? '创建水费标准' : '水费标准已存在');

    const [electricTariff1, createdET1] = await Tariff.findOrCreate({
      where: { tariff_type: 'electric', tier_start: 0 },
      defaults: {
        tariff_type: 'electric',
        tariff_name: '基础电费（第一阶梯）',
        price: 0.60,
        unit: '元/度',
        tier_start: 0,
        tier_end: 200,
        is_default: true,
        effective_date: new Date('2023-01-01'),
        status: 'active',
        description: '月用电量0-200度，0.60元/度'
      }
    });
    console.log(createdET1 ? '创建电费标准' : '电费标准已存在');

    const [notice1, createdN1] = await Notification.findOrCreate({
      where: { title: '关于2024年春季学期水电缴费的通知' },
      defaults: {
        title: '关于2024年春季学期水电缴费的通知',
        content: '各位同学：\n\n2024年春季学期的水电费账单已生成，请各位同学及时登录系统查询并缴费。\n\n缴费截止日期：2024年3月15日\n\n逾期未缴将产生滞纳金，请务必按时缴费。\n\n后勤管理处\n2024年2月20日',
        notification_type: 'notice',
        target_audience: 'all',
        publish_date: new Date('2024-02-20'),
        is_important: true,
        is_top: true,
        status: 'published',
        created_by: superAdmin.id
      }
    });
    console.log(createdN1 ? '创建通知公告' : '通知公告已存在');

    const firstRoom = await Room.findOne({ order: [['id', 'ASC']] });
    
    if (firstRoom) {
      const [student, created3] = await User.findOrCreate({
        where: { username: 'student001' },
        defaults: {
          username: 'student001',
          password: hashedPassword,
          name: '张三',
          role: 'student',
          phone: '13800138010',
          email: 'student001@campus.com',
          gender: 'male',
          department: '计算机科学与技术学院',
          class_name: '计算机2021级1班',
          room_id: firstRoom.id,
          balance: 100.00,
          status: 'active'
        }
      });
      console.log(created3 ? '创建学生账户: student001' : '学生账户已存在');

      const [student2, created4] = await User.findOrCreate({
        where: { username: 'student002' },
        defaults: {
          username: 'student002',
          password: hashedPassword,
          name: '李四',
          role: 'student',
          phone: '13800138011',
          email: 'student002@campus.com',
          gender: 'female',
          department: '经济管理学院',
          class_name: '工商管理2021级1班',
          room_id: firstRoom.id,
          balance: 50.00,
          status: 'active'
        }
      });
      console.log(created4 ? '创建学生账户: student002' : '学生账户已存在');
    }

    console.log('\n========================================');
    console.log('数据初始化完成！');
    console.log('========================================');
    console.log('\n演示账户：');
    console.log('----------------------------------------');
    console.log('超级管理员：admin001 / 123456');
    console.log('管理员：    admin002 / 123456');
    console.log('学生：      student001 / 123456');
    console.log('学生：      student002 / 123456');
    console.log('----------------------------------------\n');

    process.exit(0);
  } catch (error) {
    console.error('数据初始化失败:', error);
    process.exit(1);
  }
};

initData();
