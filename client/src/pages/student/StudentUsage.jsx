import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, DatePicker, Select, message, Descriptions, Row, Col, Statistic } from 'antd';
import { ThunderboltOutlined, WaterDropOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { usageApi } from '../../services/api';

const { RangePicker } = DatePicker;
const { Option } = Select;

const StudentUsage = () => {
  const [loading, setLoading] = useState(false);
  const [usages, setUsages] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filters, setFilters] = useState({
    billing_cycle: '',
    usage_type: ''
  });
  const [summary, setSummary] = useState({ waterTotal: 0, electricTotal: 0, totalRecords: 0 });

  useEffect(() => {
    fetchUsages();
  }, [filters]);

  const fetchUsages = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        pageSize: pagination.pageSize,
        ...filters
      };
      
      const response = await usageApi.getMyUsage(params);
      
      if (response.success) {
        setUsages(response.data.usages);
        setSummary(response.data.summary);
        setPagination(prev => ({
          ...prev,
          total: response.data.usages?.length || 0
        }));
      }
    } catch (error) {
      message.error('获取用量数据失败');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: '用量类型',
      dataIndex: 'usage_type',
      key: 'usage_type',
      width: 100,
      render: (type) => {
        const icon = type === 'water' ? <WaterDropOutlined /> : <ThunderboltOutlined />;
        const color = type === 'water' ? 'blue' : 'orange';
        const text = type === 'water' ? '水费' : '电费';
        return (
          <Tag icon={icon} color={color}>
            {text}
          </Tag>
        );
      }
    },
    {
      title: '起始读数',
      dataIndex: 'start_reading',
      key: 'start_reading',
      width: 120,
      render: (val) => val?.toFixed(2) || '0.00'
    },
    {
      title: '结束读数',
      dataIndex: 'end_reading',
      key: 'end_reading',
      width: 120,
      render: (val) => val?.toFixed(2) || '0.00'
    },
    {
      title: '使用量',
      dataIndex: 'usage_amount',
      key: 'usage_amount',
      width: 120,
      render: (val) => <strong style={{ color: val > 0 ? '#1890ff' : '#f5222d' }}>
        {val?.toFixed(2) || '0.00'} {val > 0 ? '(吨/度)' : ''}
      </strong>
    },
    {
      title: '计费周期',
      dataIndex: 'billing_cycle',
      key: 'billing_cycle',
      width: 120
    },
    {
      title: '记录日期',
      dataIndex: 'usage_date',
      key: 'usage_date',
      width: 180,
      render: (date) => date ? dayjs(date).format('YYYY-MM-DD HH:mm') : '-'
    },
    {
      title: '是否异常',
      dataIndex: 'is_abnormal',
      key: 'is_abnormal',
      width: 100,
      render: (abnormal, record) => (
        <Tag color={abnormal ? 'error' : 'success'}>
          {abnormal ? '异常' : '正常'}
        </Tag>
      )
    }
  ];

  const handleTableChange = (newPagination) => {
    setPagination(prev => ({
      ...prev,
      current: newPagination.current,
      pageSize: newPagination.pageSize
    }));
  };

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>用量查询</h2>
      
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="总用水量"
              value={summary.waterTotal}
              precision={2}
              prefix={<WaterDropOutlined style={{ color: '#1890ff' }} />}
              suffix="吨"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="总用电量"
              value={summary.electricTotal}
              precision={2}
              prefix={<ThunderboltOutlined style={{ color: '#fa8c16' }} />}
              suffix="度"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="记录条数"
              value={summary.totalRecords}
              prefix={<WaterDropOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card 
        title="用量记录"
        extra={
          <div style={{ display: 'flex', gap: 16 }}>
            <Select
              placeholder="选择用量类型"
              style={{ width: 150 }}
              allowClear
              value={filters.usage_type || undefined}
              onChange={(val) => setFilters(prev => ({ ...prev, usage_type: val || '' }))}
            >
              <Option value="water">水费</Option>
              <Option value="electric">电费</Option>
            </Select>
            <Select
              placeholder="选择计费周期"
              style={{ width: 150 }}
              allowClear
              value={filters.billing_cycle || undefined}
              onChange={(val) => setFilters(prev => ({ ...prev, billing_cycle: val || '' }))}
            >
              {[...Array(12)].map((_, i) => {
                const date = dayjs().subtract(i, 'month');
                const cycle = date.format('YYYY-MM');
                return <Option key={cycle} value={cycle}>{cycle}</Option>;
              })}
            </Select>
          </div>
        }
      >
        <Table
          columns={columns}
          dataSource={usages}
          rowKey="id"
          loading={loading}
          pagination={false}
          bordered
        />
      </Card>
    </div>
  );
};

export default StudentUsage;
