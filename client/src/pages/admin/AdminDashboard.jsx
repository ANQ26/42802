import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, message, DatePicker, Select } from 'antd';
import {
  UserOutlined,
  HomeOutlined,
  ThunderboltOutlined,
  WalletOutlined,
  ToolOutlined,
  BellOutlined,
  WarningOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import dayjs from 'dayjs';
import { statsApi, repairApi, billApi, notificationApi } from '../../services/api';

const { RangePicker } = DatePicker;
const { Option } = Select;

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const AdminDashboard = () => {
  const [loading, setLoading] = useState(false);
  const [dashboardData, setDashboardData] = useState({});
  const [usageTrends, setUsageTrends] = useState([]);
  const [recentRepairs, setRecentRepairs] = useState([]);
  const [recentNotices, setRecentNotices] = useState([]);
  const [billStats, setBillStats] = useState({});
  const [period, setPeriod] = useState('monthly');

  useEffect(() => {
    fetchDashboardData();
  }, [period]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, repairsRes, noticesRes, billsRes, trendsRes] = await Promise.all([
        statsApi.getDashboardStats({ period }),
        repairApi.getRepairs({ pageSize: 5 }),
        notificationApi.getNotifications({ pageSize: 5 }),
        billApi.getBillStats({}),
        statsApi.getUsageTrends({ type: period })
      ]);

      if (statsRes.success) {
        setDashboardData(statsRes.data.summary);
      }

      if (repairsRes.success) {
        setRecentRepairs(repairsRes.data.repairs);
      }

      if (noticesRes.success) {
        setRecentNotices(noticesRes.data.notifications);
      }

      if (billsRes.success) {
        setBillStats(billsRes.data);
      }

      if (trendsRes.success) {
        const { waterTrends, electricTrends } = trendsRes.data;
        const merged = [];
        const maxLength = Math.max(waterTrends?.length || 0, electricTrends?.length || 0);
        
        for (let i = 0; i < maxLength; i++) {
          const water = waterTrends?.[i] || {};
          const electric = electricTrends?.[i] || {};
          merged.push({
            period: water.period || electric.period || '',
            waterUsage: water.totalUsage || 0,
            electricUsage: electric.totalUsage || 0
          });
        }
        setUsageTrends(merged);
      }
    } catch (error) {
      message.error('获取数据失败');
    } finally {
      setLoading(false);
    }
  };

  const getStatusTag = (status) => {
    const statusMap = {
      pending: { color: 'orange', text: '待处理' },
      assigned: { color: 'blue', text: '已派单' },
      in_progress: { color: 'processing', text: '维修中' },
      completed: { color: 'success', text: '已完成' },
      unpaid: { color: 'orange', text: '未支付' },
      paid: { color: 'success', text: '已支付' },
      overdue: { color: 'error', text: '已逾期' }
    };
    const s = statusMap[status] || { color: 'default', text: status };
    return <Tag color={s.color}>{s.text}</Tag>;
  };

  const repairColumns = [
    {
      title: '报修编号',
      dataIndex: 'repair_no',
      key: 'repair_no',
      width: 150
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => getStatusTag(status),
      width: 100
    }
  ];

  const noticeColumns = [
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true
    },
    {
      title: '类型',
      dataIndex: 'notification_type',
      key: 'notification_type',
      render: (type) => {
        const typeMap = {
          notice: '公告',
          water_cut: '停水通知',
          power_cut: '停电通知',
          reminder: '提醒'
        };
        return <Tag>{typeMap[type] || type}</Tag>;
      },
      width: 100
    },
    {
      title: '发布时间',
      dataIndex: 'publish_date',
      key: 'publish_date',
      render: (date) => date ? dayjs(date).format('YYYY-MM-DD') : '-',
      width: 120
    }
  ];

  const billingStatusData = billStats?.byStatus?.map(s => ({
    name: s.status === 'unpaid' ? '未支付' : 
          s.status === 'paid' ? '已支付' : 
          s.status === 'partial_paid' ? '部分支付' : 
          s.status === 'overdue' ? '已逾期' : s.status,
    value: s.count
  })) || [];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ margin: 0 }}>工作台</h2>
        <div style={{ display: 'flex', gap: 16 }}>
          <Select
            value={period}
            onChange={setPeriod}
            style={{ width: 150 }}
          >
            <Option value="weekly">本周</Option>
            <Option value="monthly">本月</Option>
            <Option value="yearly">本年</Option>
          </Select>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总用户数"
              value={dashboardData?.users?.total || 0}
              prefix={<UserOutlined />}
            />
            <div style={{ marginTop: 8, color: '#666' }}>
              活跃用户：{dashboardData?.users?.active || 0}
            </div>
          </Card>
        </Col>
        
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="楼栋/房间数"
              value={dashboardData?.campus?.totalBuildings || 0}
              suffix={`/ ${dashboardData?.campus?.totalRooms || 0}`}
              prefix={<HomeOutlined />}
            />
            <div style={{ marginTop: 8, color: '#666' }}>
              入住率：{dashboardData?.campus?.occupancyRate || '0'}%
            </div>
          </Card>
        </Col>
        
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总收入"
              value={dashboardData?.billing?.totalBillAmount || 0}
              precision={2}
              prefix={<WalletOutlined />}
              suffix="元"
              valueStyle={{ color: '#3f8600' }}
            />
            <div style={{ marginTop: 8, color: '#666' }}>
              收缴率：{dashboardData?.billing?.collectionRate || '0'}%
            </div>
          </Card>
        </Col>
        
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="待处理报修"
              value={dashboardData?.repairs?.pendingRepairs || 0}
              prefix={<ToolOutlined />}
              valueStyle={{ color: '#cf1322' }}
            />
            <div style={{ marginTop: 8, color: '#666' }}>
              已完成：{dashboardData?.repairs?.completedRepairs || 0}
            </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={16}>
          <Card title="用量趋势">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={usageTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="waterUsage" stroke="#1890ff" name="用水量(吨)" />
                <Line type="monotone" dataKey="electricUsage" stroke="#fa8c16" name="用电量(度)" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        
        <Col xs={24} lg={8}>
          <Card title="账单状态分布">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={billingStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {billingStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="最新报修">
            <Table
              columns={repairColumns}
              dataSource={recentRepairs}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        
        <Col xs={24} lg={12}>
          <Card title="最新公告">
            <Table
              columns={noticeColumns}
              dataSource={recentNotices}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default AdminDashboard;
