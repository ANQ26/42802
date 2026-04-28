import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, message } from 'antd';
import zhCN from 'antd/locale/zh_CN';

import Login from './pages/Login';

import AdminLayout from './layouts/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';

import StudentLayout from './layouts/StudentLayout';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentUsage from './pages/student/StudentUsage';
import StudentBills from './pages/student/StudentBills';
import StudentPayments from './pages/student/StudentPayments';
import StudentRepairs from './pages/student/StudentRepairs';
import StudentNotifications from './pages/student/StudentNotifications';
import StudentProfile from './pages/student/StudentProfile';

import useAuthStore from './store/authStore';

const ProtectedRoute = ({ children, requiredRoles = [] }) => {
  const { isAuthenticated, user } = useAuthStore();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRoles.length > 0 && !requiredRoles.includes(user?.role)) {
    message.error('您没有权限访问此页面');
    if (user?.role === 'student') {
      return <Navigate to="/student/dashboard" replace />;
    } else {
      return <Navigate to="/admin/dashboard" replace />;
    }
  }

  return children;
};

const RedirectRoute = () => {
  const { isAuthenticated, user } = useAuthStore();
  
  if (isAuthenticated) {
    if (user?.role === 'student') {
      return <Navigate to="/student/dashboard" replace />;
    } else {
      return <Navigate to="/admin/dashboard" replace />;
    }
  }
  
  return <Navigate to="/login" replace />;
};

function App() {
  const { initializeAuth } = useAuthStore();

  useEffect(() => {
    initializeAuth();
  }, []);

  message.config({
    top: 100,
    duration: 3,
    maxCount: 3
  });

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#1890ff',
          borderRadius: 6,
        },
      }}
    >
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<RedirectRoute />} />
          
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute requiredRoles={['admin', 'super_admin']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="buildings" element={<div>楼栋管理</div>} />
            <Route path="rooms" element={<div>房间管理</div>} />
            <Route path="meters" element={<div>水电表管理</div>} />
            <Route path="usages" element={<div>用量管理</div>} />
            <Route path="tariffs" element={<div>收费标准</div>} />
            <Route path="bills" element={<div>账单管理</div>} />
            <Route path="payments" element={<div>支付记录</div>} />
            <Route path="repairs" element={<div>报修管理</div>} />
            <Route path="notifications" element={<div>通知公告</div>} />
            <Route path="logs" element={<div>系统日志</div>} />
            <Route path="statistics" element={<div>统计分析</div>} />
            <Route path="profile" element={<div>个人中心</div>} />
            <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
          </Route>

          <Route
            path="/student/*"
            element={
              <ProtectedRoute requiredRoles={['student']}>
                <StudentLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="usage" element={<StudentUsage />} />
            <Route path="bills" element={<StudentBills />} />
            <Route path="payments" element={<StudentPayments />} />
            <Route path="repairs" element={<StudentRepairs />} />
            <Route path="notifications" element={<StudentNotifications />} />
            <Route path="profile" element={<StudentProfile />} />
            <Route path="*" element={<Navigate to="/student/dashboard" replace />} />
          </Route>

          <Route path="*" element={<RedirectRoute />} />
        </Routes>
      </Router>
    </ConfigProvider>
  );
}

export default App;
