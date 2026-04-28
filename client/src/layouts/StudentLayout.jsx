import React, { useState } from 'react';
import { Layout, Menu, theme, Dropdown, Avatar, Button, Badge } from 'antd';
import {
  DashboardOutlined,
  ThunderboltOutlined,
  MoneyCollectOutlined,
  ToolOutlined,
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined
} from '@ant-design/icons';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';

const { Header, Sider, Content } = Layout;

const StudentLayout = () => {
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
      onClick: () => navigate('/student/profile')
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
      key: '/student/dashboard',
      icon: <DashboardOutlined />,
      label: '首页',
      onClick: () => navigate('/student/dashboard')
    },
    {
      key: '/student/usage',
      icon: <ThunderboltOutlined />,
      label: '用量查询',
      onClick: () => navigate('/student/usage')
    },
    {
      key: '/student/bills',
      icon: <MoneyCollectOutlined />,
      label: '账单管理',
      onClick: () => navigate('/student/bills')
    },
    {
      key: '/student/payments',
      icon: <MoneyCollectOutlined />,
      label: '缴费记录',
      onClick: () => navigate('/student/payments')
    },
    {
      key: '/student/repairs',
      icon: <ToolOutlined />,
      label: '报修管理',
      onClick: () => navigate('/student/repairs')
    },
    {
      key: '/student/notifications',
      icon: <BellOutlined />,
      label: '通知公告',
      onClick: () => navigate('/student/notifications')
    }
  ];

  const getSelectedKeys = () => {
    const path = location.pathname;
    return [path];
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
            <Badge count={2}>
              <Button type="text" icon={<BellOutlined />} onClick={() => navigate('/student/notifications')} />
            </Badge>
            <Dropdown menu={{ items: userMenu }} placement="bottomRight">
              <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Avatar icon={<UserOutlined />} />
                <span>{user?.name || '学生'}</span>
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

export default StudentLayout;
