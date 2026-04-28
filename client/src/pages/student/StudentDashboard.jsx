import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, message } from 'antd';
import {
  ThunderboltOutlined,
  WalletOutlined,
  WarningOutlined,
  ToolOutlined,
  WaterDropOutlined
} from '@ant-design/icons';
import { billApi, repairApi, notificationApi, usageApi } from '../../services/api';
import useAuthStore from '../../store/authStore';

const StudentDashboard = () => {
  const [loading, setLoading] = useState(false);
  const [billSummary, setBillSummary] = useState({});
  const [repairSummary, setRepairSummary] = useState({});
  const [recentNotices, setRecentNotices] = useState([]);
  const [myUsage, setMyUsage] = useState({});
  const { user } = useAuthStore();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [billsRes, repairsRes, noticesRes, usageRes] = await Promise.all([
        billApi.getMyBills({ pageSize: 1 }),
        repairApi.getMyRepairs({ pageSize: 1 }),
        notificationApi.getMyNotifications({ pageSize: 5 }),
        usageApi.getMyUsage({})
      ]);

      if (billsRes.success) {
        setBillSummary(billsRes.data.summary);
      }

      if (repairsRes.success) {
        setRepairSummary(repairsRes.data.summary);
      }

      if (noticesRes.success) {
        setRecentNotices(noticesRes.data.notifications);
      }

      if (usageRes.success) {
        setMyUsage(usageRes.data.summary);
      }
    } catch (error) {
      message.error('获取数据失败');
    } finally {
      setLoading(false);
    }
  };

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
        const colorMap = {
          notice: 'blue',
          water_cut: 'cyan',
          power_cut: 'orange',
          reminder: 'gold',
          system: 'purple'
        };
        const nameMap = {
          notice: '公告',
          water_cut: '停水通知',
          power_cut: '停电通知',
          reminder: '提醒',
          system: '系统消息'
        };
        return <Tag color={colorMap[type]}>{nameMap[type]}</Tag>;
      }
    },
    {
      title: '发布时间',
      dataIndex: 'publish_date',
      key: 'publish_date',
      render: (date) => new Date(date).toLocaleDateString()
    }
  ];

  const getStatusTag = (status) => {
    const statusMap = {
      pending: { color: 'orange', text: '待处理' },
      assigned: { color: 'blue', text: '已派单' },
      in_progress: { color: 'processing', text: '维修中' },
      completed: { color: 'success', text: '已完成' },
      cancelled: { color: 'default', text: '已取消' }
    };
    const s = statusMap[status] || { color: 'default', text: status };
    return <Tag color={s.color}>{s.text}</Tag>;
  };

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>欢迎回来，{user?.name || '同学'}</h2>
      
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="账户余额"
              value={user?.balance || 0}
              precision={2}
              prefix={<WalletOutlined />}
              suffix="元"
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="待缴金额"
              value={billSummary?.totalUnpaid || 0}
              precision={2}
              prefix={<WarningOutlined />}
              suffix="元"
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="本月用水量"
              value={myUsage?.waterTotal || 0}
              precision={2}
              prefix={<WaterDropOutlined />}
              suffix="吨"
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="本月用电量"
              value={myUsage?.electricTotal || 0}
              precision={2}
              prefix={<ThunderboltOutlined />}
              suffix="度"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="报修状态" extra={<ToolOutlined />}>
            <Row gutter={16}>
              <Col span={8}>
                <Statistic title="待处理" value={repairSummary?.pendingCount || 0} />
              </Col>
              <Col span={8}>
                <Statistic title="处理中" value={repairSummary?.inProgressCount || 0} />
              </Col>
              <Col span={8}>
                <Statistic title="已完成" value={repairSummary?.completedCount || 0} />
              </Col>
            </Row>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="最新通知" extra={<a href="/student/notifications">查看全部</a>}>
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

export default StudentDashboard;
