import React, { useState } from 'react';
import { Form, Input, Button, Card, message, Typography, Select } from 'antd';
import { UserOutlined, LockOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';

const { Title, Text } = Typography;

const Login = () => {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { login } = useAuthStore();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const result = await login(values.username, values.password);
      
      if (result.success) {
        message.success('登录成功');
        
        const { user } = result;
        if (user.role === 'student') {
          navigate('/student/dashboard');
        } else {
          navigate('/admin/dashboard');
        }
      } else {
        message.error(result.message || '登录失败');
      }
    } catch (error) {
      message.error(error.message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (type) => {
    if (type === 'student') {
      form.setFieldsValue({
        username: 'student001',
        password: '123456'
      });
    } else {
      form.setFieldsValue({
        username: 'admin001',
        password: '123456'
      });
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    }}>
      <Card 
        style={{ 
          width: 420, 
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          borderRadius: 16
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <ThunderboltOutlined 
            style={{ 
              fontSize: 48, 
              color: '#1890ff',
              marginBottom: 16
            }} 
          />
          <Title level={3} style={{ marginBottom: 8 }}>
            大学城水电管理系统
          </Title>
          <Text type="secondary">请登录您的账户</Text>
        </div>

        <Form
          form={form}
          name="login"
          onFinish={onFinish}
          size="large"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input 
              prefix={<UserOutlined />} 
              placeholder="用户名/学号/工号" 
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password 
              prefix={<LockOutlined />} 
              placeholder="密码" 
            />
          </Form.Item>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={loading}
              block
              style={{ height: 48, fontSize: 16 }}
            >
              登录
            </Button>
          </Form.Item>
        </Form>

        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <Text type="secondary">演示账户：</Text>
          <div style={{ marginTop: 8 }}>
            <Button 
              type="link" 
              size="small"
              onClick={() => fillDemoAccount('student')}
            >
              学生账户 (student001)
            </Button>
            <span style={{ margin: '0 8px' }}>|</span>
            <Button 
              type="link" 
              size="small"
              onClick={() => fillDemoAccount('admin')}
            >
              管理员账户 (admin001)
            </Button>
          </div>
          <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
            密码均为：123456
          </Text>
        </div>
      </Card>
    </div>
  );
};

export default Login;
