import React, { useState } from 'react';
import { Layout, Menu, theme, Dropdown, Avatar, Button, Badge } from 'antd';
import {
  DashboardOutlined,
  UserOutlined,
  HomeOutlined,
  ThunderboltOutlined,
  MoneyCollectOutlined,
  ToolOutlined,
  BellOutlined,
  FileTextOutlined,
  BarChartOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined
} from '@ant-design/icons';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';

const { Header, Sider, Content } = Layout;

const AdminLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userMenu = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人中心',
      onClick: () => navigate('/admin/profile')
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      danger: true,
      onClick: handleLogout
    }
  ];

  const menuItems = [
    {
      key: '/admin/dashboard',
      icon: <DashboardOutlined />,
      label: '工作台',
      onClick: () => navigate('/admin/dashboard')
    },
    {
      key: 'campus',
      icon: <HomeOutlined />,
      label: '校区管理',
      children: [
        {
          key: '/admin/buildings',
          icon: <HomeOutlined />,
          label: '楼栋管理',
          onClick: () => navigate('/admin/buildings')
        },
        {
          key: '/admin/rooms',
          icon: <HomeOutlined />,
          label: '房间管理',
          onClick: () => navigate('/admin/rooms')
        },
        {
          key: '/admin/users',
          icon: <UserOutlined />,
          label: '用户管理',
          onClick: () => navigate('/admin/users')
        }
      ]
    },
    {
      key: 'meter',
      icon: <ThunderboltOutlined />,
      label: '水电管理',
      children: [
        {
          key: '/admin/meters',
          icon: <ThunderboltOutlined />,
          label: '水电表管理',
          onClick: () => navigate('/admin/meters')
        },
        {
          key: '/admin/usages',
          icon: <ThunderboltOutlined />,
          label: '用量管理',
          onClick: () => navigate('/admin/usages')
        },
        {
          key: '/admin/tariffs',
          icon: <MoneyCollectOutlined />,
          label: '收费标准',
          onClick: () => navigate('/admin/tariffs')
        }
      ]
    },
    {
      key: 'billing',
      icon: <MoneyCollectOutlined />,
      label: '账单管理',
      children: [
        {
          key: '/admin/bills',
          icon: <FileTextOutlined />,
          label: '账单列表',
          onClick: () => navigate('/admin/bills')
        },
        {
          key: '/admin/payments',
          icon: <MoneyCollectOutlined />,
          label: '支付记录',
          onClick: () => navigate('/admin/payments')
        }
      ]
    },
    {
      key: '/admin/repairs',
      icon: <ToolOutlined />,
      label: '报修管理',
      onClick: () => navigate('/admin/repairs')
    },
    {
      key: '/admin/notifications',
      icon: <BellOutlined />,
      label: '通知公告',
      onClick: () => navigate('/admin/notifications')
    },
    {
      key: 'stats',
      icon: <BarChartOutlined />,
      label: '统计分析',
      children: [
        {
          key: '/admin/statistics',
          icon: <BarChartOutlined />,
          label: '数据统计',
          onClick: () => navigate('/admin/statistics')
        },
        {
          key: '/admin/logs',
          icon: <FileTextOutlined />,
          label: '系统日志',
          onClick: () => navigate('/admin/logs')
        }
      ]
    }
  ];

  const getSelectedKeys = () => {
    const path = location.pathname;
    return [path];
  };

  const getOpenKeys = () => {
    const path = location.pathname;
    if (path.includes('/admin/buildings') || 
        path.includes('/admin/rooms') || 
        path.includes('/admin/users')) {
      return ['campus'];
    }
    if (path.includes('/admin/meters') || 
        path.includes('/admin/usages') || 
        path.includes('/admin/tariffs')) {
      return ['meter'];
    }
    if (path.includes('/admin/bills') || 
        path.includes('/admin/payments')) {
      return ['billing'];
    }
    if (path.includes('/admin/statistics') || 
        path.includes('/admin/logs')) {
      return ['stats'];
    }
    return [];
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        trigger={null} 
        collapsible 
        collapsed={collapsed}
        theme="dark"
      >
        <div style={{ 
          height: 64, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          background: 'rgba(255, 255, 255, 0.1)'
        }}>
          {collapsed ? (
            <span style={{ color: '#fff', fontSize: 18, fontWeight: 'bold' }}>水电</span>
          ) : (
            <span style={{ color: '#fff', fontSize: 18, fontWeight: 'bold' }}>大学城水电管理系统</span>
          )}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={getSelectedKeys()}
          defaultOpenKeys={getOpenKeys()}
          items={menuItems}
        />
      </Sider>
      <Layout>
        <Header style={{ 
          padding: '0 16px', 
          background: colorBgContainer,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: '16px', width: 64, height: 64 }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Badge count={3}>
              <Button type="text" icon={<BellOutlined />} onClick={() => navigate('/admin/notifications')} />
            </Badge>
            <Dropdown menu={{ items: userMenu }} placement="bottomRight">
              <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Avatar icon={<UserOutlined />} />
                <span>{user?.name || '管理员'}</span>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content
          style={{
            margin: 24,
            padding: 24,
            minHeight: 280,
            background: colorBgContainer,
            borderRadius: borderRadiusLG,
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default AdminLayout;
