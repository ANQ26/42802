const express = require('express');
const { body, param } = require('express-validator');
const userController = require('../controllers/userController');
const { authenticateToken, authorizeRoles, authorizeSelfOrAdmin } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  userController.getUsers
);

router.get(
  '/profile',
  authenticateToken,
  userController.getMyProfile
);

router.put(
  '/profile',
  authenticateToken,
  [
    body('name').optional().notEmpty().withMessage('姓名不能为空'),
    body('phone').optional().isMobilePhone('zh-CN').withMessage('请输入有效的手机号'),
    body('email').optional().isEmail().withMessage('请输入有效的邮箱')
  ],
  userController.updateProfile
);

router.get(
  '/:id',
  authenticateToken,
  authorizeSelfOrAdmin,
  [
    param('id').isInt().withMessage('用户ID必须是整数')
  ],
  userController.getUserById
);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'super_admin'),
  [
    body('username').notEmpty().withMessage('用户名不能为空'),
    body('password').notEmpty().withMessage('密码不能为空')
    .isLength({ min: 6 }).withMessage('密码长度至少6位'),
    body('name').notEmpty().withMessage('姓名不能为空'),
    body('role').optional().isIn(['student', 'admin', 'super_admin']).withMessage('角色无效')
  ],
  userController.createUser
);

router.put(
  '/:id',
  authenticateToken,
  authorizeSelfOrAdmin,
  [
    param('id').isInt().withMessage('用户ID必须是整数')
  ],
  userController.updateUser
);

router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('super_admin'),
  [
    param('id').isInt().withMessage('用户ID必须是整数')
  ],
  userController.deleteUser
);

module.exports = router;
