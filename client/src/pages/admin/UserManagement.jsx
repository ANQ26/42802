import React, { useState, useEffect } from 'react';
import { Table, Card, Button, Modal, Form, Input, Select, message, Space, Popconfirm, Tag, Descriptions } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, UserOutlined } from '@ant-design/icons';
import { userApi, buildingApi, roomApi } from '../../services/api';
import dayjs from 'dayjs';

const { Option } = Select;
const { Search } = Input;

const UserManagement = () => {
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    status: '',
    building_id: ''
  });
  const [buildings, setBuildings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();

  useEffect(() => {
    fetchUsers();
    fetchBuildings();
  }, [filters]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        pageSize: pagination.pageSize,
        ...filters
      };
      
      const response = await userApi.getUsers(params);
      
      if (response.success) {
        setUsers(response.data.users);
        setPagination(prev => ({
          ...prev,
          total: response.data.pagination?.total || 0
        }));
      }
    } catch (error) {
      message.error('获取用户数据失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchBuildings = async () => {
    try {
      const response = await buildingApi.getBuildings({ pageSize: 1000 });
      if (response.success) {
        setBuildings(response.data.buildings);
      }
    } catch (error) {
      console.error('获取楼栋数据失败');
    }
  };

  const fetchRooms = async (buildingId) => {
    if (!buildingId) {
      setRooms([]);
      return;
    }
    try {
      const response = await roomApi.getRooms({ building_id: buildingId, pageSize: 1000 });
      if (response.success) {
        setRooms(response.data.rooms);
      }
    } catch (error) {
      console.error('获取房间数据失败');
    }
  };

  const getRoleTag = (role) => {
    const roleMap = {
      student: { color: 'blue', text: '学生' },
      admin: { color: 'orange', text: '管理员' },
      super_admin: { color: 'red', text: '超级管理员' }
    };
    const r = roleMap[role] || { color: 'default', text: role };
    return <Tag color={r.color}>{r.text}</Tag>;
  };

  const getStatusTag = (status) => {
    const statusMap = {
      active: { color: 'success', text: '正常' },
      inactive: { color: 'error', text: '禁用' }
    };
    const s = statusMap[status] || { color: 'default', text: status };
    return <Tag color={s.color}>{s.text}</Tag>;
  };

  const handleCreate = async (values) => {
    setSubmitLoading(true);
    try {
      const response = await userApi.createUser(values);
      
      if (response.success) {
        message.success('用户创建成功');
        setCreateModalVisible(false);
        form.resetFields();
        fetchUsers();
      }
    } catch (error) {
      message.error(error.message || '创建失败');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = (record) => {
    setSelectedUser(record);
    editForm.setFieldsValue({
      name: record.name,
      phone: record.phone,
      email: record.email,
      gender: record.gender,
      department: record.department,
      class_name: record.class_name,
      room_id: record.room_id,
      status: record.status,
      role: record.role
    });
    if (record.room?.building_id) {
      fetchRooms(record.room.building_id);
    }
    setEditModalVisible(true);
  };

  const handleUpdate = async (values) => {
    setSubmitLoading(true);
    try {
      const response = await userApi.updateUser(selectedUser.id, values);
      
      if (response.success) {
        message.success('用户更新成功');
        setEditModalVisible(false);
        fetchUsers();
      }
    } catch (error) {
      message.error(error.message || '更新失败');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const response = await userApi.deleteUser(id);
      
      if (response.success) {
        message.success('用户删除成功');
        fetchUsers();
      }
    } catch (error) {
      message.error(error.message || '删除失败');
    }
  };

  const handleViewDetail = (record) => {
    setSelectedUser(record);
    setDetailModalVisible(true);
  };

  const columns = [
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      width: 120
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 100
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 100,
      render: (role) => getRoleTag(role)
    },
    {
      title: '院系',
      dataIndex: 'department',
      key: 'department',
      width: 150,
      render: (val) => val || '-'
    },
    {
      title: '班级',
      dataIndex: 'class_name',
      key: 'class_name',
      width: 100,
      render: (val) => val || '-'
    },
    {
      title: '宿舍',
      dataIndex: 'room',
      key: 'room',
      width: 150,
      render: (room) => room ? `${room.building?.building_name || ''} ${room.room_no}` : '-'
    },
    {
      title: '余额',
      dataIndex: 'balance',
      key: 'balance',
      width: 100,
      render: (val) => <span style={{ color: val > 0 ? '#3f8600' : '#f5222d' }}>
        ¥{val?.toFixed(2) || '0.00'}
      </span>
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (status) => getStatusTag(status)
    },
    {
      title: '注册时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 160,
      render: (date) => date ? dayjs(date).format('YYYY-MM-DD HH:mm') : '-'
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button 
            type="link" 
            size="small"
            onClick={() => handleViewDetail(record)}
          >
            详情
          </Button>
          <Button 
            type="link" 
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除该用户吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button 
              type="link" 
              danger 
              size="small"
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>用户管理</h2>
      
      <Card 
        title="用户列表"
        extra={
          <div style={{ display: 'flex', gap: 16 }}>
            <Search
              placeholder="搜索用户名/姓名/电话"
              allowClear
              style={{ width: 200 }}
              onSearch={(value) => setFilters(prev => ({ ...prev, search: value }))}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            />
            <Select
              placeholder="选择角色"
              style={{ width: 120 }}
              allowClear
              value={filters.role || undefined}
              onChange={(val) => setFilters(prev => ({ ...prev, role: val || '' }))}
            >
              <Option value="student">学生</Option>
              <Option value="admin">管理员</Option>
              <Option value="super_admin">超级管理员</Option>
            </Select>
            <Select
              placeholder="选择状态"
              style={{ width: 120 }}
              allowClear
              value={filters.status || undefined}
              onChange={(val) => setFilters(prev => ({ ...prev, status: val || '' }))}
            >
              <Option value="active">正常</Option>
              <Option value="inactive">禁用</Option>
            </Select>
            <Button 
              type="primary" 
              icon={<PlusOutlined />}
              onClick={() => setCreateModalVisible(true)}
            >
              新增用户
            </Button>
          </div>
        }
      >
        <Table
          columns={columns}
          dataSource={users}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1300 }}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`
          }}
          onChange={(newPagination) => {
            setPagination(newPagination);
          }}
        />
      </Card>

      <Modal
        title="新增用户"
        open={createModalVisible}
        onCancel={() => setCreateModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          onFinish={handleCreate}
          layout="vertical"
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="username"
                label="用户名/学号"
                rules={[{ required: true, message: '请输入用户名' }]}
              >
                <Input placeholder="请输入用户名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="password"
                label="初始密码"
                rules={[
                  { required: true, message: '请输入密码' },
                  { min: 6, message: '密码长度至少6位' }
                ]}
              >
                <Input.Password placeholder="请输入初始密码" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="姓名"
                rules={[{ required: true, message: '请输入姓名' }]}
              >
                <Input placeholder="请输入姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="role"
                label="角色"
                rules={[{ required: true, message: '请选择角色' }]}
              >
                <Select placeholder="请选择角色">
                  <Option value="student">学生</Option>
                  <Option value="admin">管理员</Option>
                  <Option value="super_admin">超级管理员</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="phone"
                label="联系电话"
              >
                <Input placeholder="请输入联系电话" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="email"
                label="电子邮箱"
              >
                <Input placeholder="请输入电子邮箱" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="gender"
                label="性别"
              >
                <Select placeholder="请选择性别">
                  <Option value="male">男</Option>
                  <Option value="female">女</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="status"
                label="状态"
                initialValue="active"
              >
                <Select>
                  <Option value="active">正常</Option>
                  <Option value="inactive">禁用</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="department"
                label="院系"
              >
                <Input placeholder="请输入院系" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="class_name"
                label="班级"
              >
                <Input placeholder="请输入班级" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="room_id"
            label="分配宿舍"
          >
            <Select placeholder="请选择宿舍">
              {rooms.map(room => (
                <Option key={room.id} value={room.id}>
                  {room.building?.building_name || ''} {room.room_no}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={submitLoading}
              style={{ width: '100%', height: 40 }}
            >
              提交
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="编辑用户"
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={editForm}
          onFinish={handleUpdate}
          layout="vertical"
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="姓名"
                rules={[{ required: true, message: '请输入姓名' }]}
              >
                <Input placeholder="请输入姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="role"
                label="角色"
                rules={[{ required: true, message: '请选择角色' }]}
              >
                <Select placeholder="请选择角色">
                  <Option value="student">学生</Option>
                  <Option value="admin">管理员</Option>
                  <Option value="super_admin">超级管理员</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="phone"
                label="联系电话"
              >
                <Input placeholder="请输入联系电话" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="email"
                label="电子邮箱"
              >
                <Input placeholder="请输入电子邮箱" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="gender"
                label="性别"
              >
                <Select placeholder="请选择性别">
                  <Option value="male">男</Option>
                  <Option value="female">女</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="status"
                label="状态"
              >
                <Select>
                  <Option value="active">正常</Option>
                  <Option value="inactive">禁用</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="department"
                label="院系"
              >
                <Input placeholder="请输入院系" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="class_name"
                label="班级"
              >
                <Input placeholder="请输入班级" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="room_id"
            label="分配宿舍"
          >
            <Select 
              placeholder="请选择宿舍"
              allowClear
              onChange={(value, option) => {
                if (value) {
                  const buildingId = rooms.find(r => r.id === value)?.building_id;
                  if (buildingId) fetchRooms(buildingId);
                } else {
                  setRooms([]);
                }
              }}
            >
              {rooms.map(room => (
                <Option key={room.id} value={room.id}>
                  {room.building?.building_name || ''} {room.room_no}
                </Option>
              ))}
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
        title="用户详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={null}
        width={600}
      >
        {selectedUser && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="用户名">{selectedUser.username}</Descriptions.Item>
            <Descriptions.Item label="姓名">{selectedUser.name}</Descriptions.Item>
            <Descriptions.Item label="角色">{getRoleTag(selectedUser.role)}</Descriptions.Item>
            <Descriptions.Item label="性别">{selectedUser.gender === 'male' ? '男' : selectedUser.gender === 'female' ? '女' : '未设置'}</Descriptions.Item>
            <Descriptions.Item label="联系电话">{selectedUser.phone || '-'}</Descriptions.Item>
            <Descriptions.Item label="电子邮箱">{selectedUser.email || '-'}</Descriptions.Item>
            <Descriptions.Item label="院系">{selectedUser.department || '-'}</Descriptions.Item>
            <Descriptions.Item label="班级">{selectedUser.class_name || '-'}</Descriptions.Item>
            <Descriptions.Item label="宿舍">
              {selectedUser.room ? `${selectedUser.room.building?.building_name || ''} ${selectedUser.room.room_no}` : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="账户余额">
              <span style={{ color: selectedUser.balance > 0 ? '#3f8600' : '#f5222d' }}>
                ¥{selectedUser.balance?.toFixed(2) || '0.00'}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="状态">{getStatusTag(selectedUser.status)}</Descriptions.Item>
            <Descriptions.Item label="最后登录时间">
              {selectedUser.last_login_at ? dayjs(selectedUser.last_login_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="注册时间">
              {selectedUser.created_at ? dayjs(selectedUser.created_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
};

export default UserManagement;
