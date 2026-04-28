import React, { useState, useEffect } from 'react';
import { Card, Descriptions, Button, Modal, Form, Input, Select, message, Avatar, Tabs } from 'antd';
import { 
  UserOutlined, 
  EditOutlined,
  LockOutlined,
  HomeOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { userApi, authApi } from '../../services/api';
import useAuthStore from '../../store/authStore';

const { Option } = Select;
const { TextArea } = Input;

const StudentProfile = () => {
  const { user, setUser } = useAuthStore();
  const [profile, setProfile] = useState(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [form] = Form.useForm();
  const [passwordForm] = Form.useForm();

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await userApi.getMyProfile();
      if (response.success) {
        setProfile(response.data);
      }
    } catch (error) {
      message.error('获取个人信息失败');
    }
  };

  const handleEdit = () => {
    form.setFieldsValue({
      name: profile?.name,
      phone: profile?.phone,
      email: profile?.email,
      gender: profile?.gender
    });
    setEditModalVisible(true);
  };

  const handleUpdateProfile = async (values) => {
    setSubmitLoading(true);
    try {
      const response = await userApi.updateProfile(values);
      
      if (response.success) {
        message.success('个人信息更新成功');
        setEditModalVisible(false);
        fetchProfile();
        
        setUser({
          ...user,
          name: response.data.name,
          phone: response.data.phone,
          email: response.data.email
        });
      }
    } catch (error) {
      message.error(error.message || '更新失败');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleChangePassword = async (values) => {
    setSubmitLoading(true);
    try {
      const response = await authApi.changePassword(values);
      
      if (response.success) {
        message.success('密码修改成功');
        setPasswordModalVisible(false);
        passwordForm.resetFields();
      }
    } catch (error) {
      message.error(error.message || '密码修改失败');
    } finally {
      setSubmitLoading(false);
    }
  };

  const getGenderText = (gender) => {
    const genderMap = {
      male: '男',
      female: '女'
    };
    return genderMap[gender] || '未设置';
  };

  const tabItems = [
    {
      key: 'info',
      label: '个人信息',
      children: (
        <div>
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="用户名">{profile?.username || '-'}</Descriptions.Item>
            <Descriptions.Item label="姓名">{profile?.name || '-'}</Descriptions.Item>
            <Descriptions.Item label="性别">{getGenderText(profile?.gender)}</Descriptions.Item>
            <Descriptions.Item label="联系电话">{profile?.phone || '-'}</Descriptions.Item>
            <Descriptions.Item label="电子邮箱">{profile?.email || '-'}</Descriptions.Item>
            <Descriptions.Item label="院系">{profile?.department || '-'}</Descriptions.Item>
            <Descriptions.Item label="班级">{profile?.class_name || '-'}</Descriptions.Item>
            <Descriptions.Item label="账户余额">
              <span style={{ color: '#3f8600', fontWeight: 'bold' }}>
                ¥{profile?.balance?.toFixed(2) || '0.00'}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="宿舍">
              {profile?.room ? (
                <div>
                  <p>楼栋：{profile.room.building?.building_name || profile.room.building?.building_no || '-'}</p>
                  <p>房间号：{profile.room.room_no || '-'}</p>
                </div>
              ) : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              <span style={{ color: profile?.status === 'active' ? '#3f8600' : '#f5222d' }}>
                {profile?.status === 'active' ? '正常' : '禁用'}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="最后登录时间">
              {profile?.last_login_at ? dayjs(profile.last_login_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="注册时间">
              {profile?.created_at ? dayjs(profile.created_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
            </Descriptions.Item>
          </Descriptions>
        </div>
      )
    }
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>个人中心</h2>
      
      <Card
        style={{ marginBottom: 24 }}
        extra={
          <div style={{ display: 'flex', gap: 16 }}>
            <Button 
              type="primary" 
              icon={<EditOutlined />}
              onClick={handleEdit}
            >
              编辑资料
            </Button>
            <Button 
              icon={<LockOutlined />}
              onClick={() => setPasswordModalVisible(true)}
            >
              修改密码
            </Button>
          </div>
        }
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 24 }}>
          <Avatar size={80} icon={<UserOutlined />} />
          <div>
            <h3 style={{ margin: 0 }}>{profile?.name || '学生'}</h3>
            <p style={{ margin: '8px 0 0 0', color: '#666' }}>
              学号：{profile?.username || '-'} | 角色：学生
            </p>
          </div>
        </div>

        <Tabs items={tabItems} />
      </Card>

      <Modal
        title="编辑个人资料"
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          onFinish={handleUpdateProfile}
          layout="vertical"
        >
          <Form.Item
            name="name"
            label="姓名"
            rules={[{ required: true, message: '请输入姓名' }]}
          >
            <Input placeholder="请输入姓名" />
          </Form.Item>

          <Form.Item
            name="phone"
            label="联系电话"
            rules={[
              { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号' }
            ]}
          >
            <Input placeholder="请输入联系电话" />
          </Form.Item>

          <Form.Item
            name="email"
            label="电子邮箱"
            rules={[
              { type: 'email', message: '请输入正确的邮箱地址' }
            ]}
          >
            <Input placeholder="请输入电子邮箱" />
          </Form.Item>

          <Form.Item
            name="gender"
            label="性别"
          >
            <Select placeholder="请选择性别">
              <Option value="male">男</Option>
              <Option value="female">女</Option>
            </Select>
          </Form.Item>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={submitLoading}
              style={{ width: '100%', height: 40 }}
            >
              保存修改
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="修改密码"
        open={passwordModalVisible}
        onCancel={() => setPasswordModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form
          form={passwordForm}
          onFinish={handleChangePassword}
          layout="vertical"
        >
          <Form.Item
            name="oldPassword"
            label="原密码"
            rules={[
              { required: true, message: '请输入原密码' }
            ]}
          >
            <Input.Password placeholder="请输入原密码" />
          </Form.Item>

          <Form.Item
            name="newPassword"
            label="新密码"
            rules={[
              { required: true, message: '请输入新密码' },
              { min: 6, message: '密码长度至少6位' }
            ]}
          >
            <Input.Password placeholder="请输入新密码（至少6位）" />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            label="确认新密码"
            rules={[
              { required: true, message: '请确认新密码' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('两次输入的密码不一致'));
                }
              })
            ]}
          >
            <Input.Password placeholder="请再次输入新密码" />
          </Form.Item>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={submitLoading}
              style={{ width: '100%', height: 40 }}
            >
              确认修改
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default StudentProfile;
