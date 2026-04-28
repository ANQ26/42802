import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Button, Modal, Form, Input, Select, message, Statistic, Row, Col } from 'antd';
import { 
  ReloadOutlined, 
  CreditCardOutlined,
  WalletOutlined,
  AlipayCircleOutlined,
  WechatOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { paymentApi } from '../../services/api';
import useAuthStore from '../../store/authStore';

const { Option } = Select;

const StudentPayments = () => {
  const [loading, setLoading] = useState(false);
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filters, setFilters] = useState({
    payment_type: '',
    status: ''
  });
  const [rechargeModalVisible, setRechargeModalVisible] = useState(false);
  const [rechargeLoading, setRechargeLoading] = useState(false);
  const [form] = Form.useForm();
  const { user } = useAuthStore();

  useEffect(() => {
    fetchPayments();
  }, [filters]);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        pageSize: pagination.pageSize,
        ...filters
      };
      
      const response = await paymentApi.getMyPayments(params);
      
      if (response.success) {
        setPayments(response.data.payments);
        setPagination(prev => ({
          ...prev,
          total: response.data.pagination?.total || 0
        }));
      }
    } catch (error) {
      message.error('获取支付记录失败');
    } finally {
      setLoading(false);
    }
  };

  const getPaymentTypeTag = (type) => {
    const typeMap = {
      bill_payment: { color: 'blue', text: '账单支付', icon: <CreditCardOutlined /> },
      recharge: { color: 'green', text: '账户充值', icon: <WalletOutlined /> }
    };
    const t = typeMap[type] || { color: 'default', text: type };
    return <Tag icon={t.icon} color={t.color}>{t.text}</Tag>;
  };

  const getPaymentMethodIcon = (method) => {
    const iconMap = {
      balance: <WalletOutlined style={{ color: '#1890ff' }} />,
      alipay: <AlipayCircleOutlined style={{ color: '#1677ff' }} />,
      wechat: <WechatOutlined style={{ color: '#07c160' }} />,
      bank: <CreditCardOutlined style={{ color: '#fa8c16' }} />
    };
    return iconMap[method] || <CreditCardOutlined />;
  };

  const getStatusTag = (status) => {
    const statusMap = {
      pending: { color: 'orange', text: '处理中' },
      success: { color: 'success', text: '成功' },
      failed: { color: 'error', text: '失败' },
      refunded: { color: 'default', text: '已退款' }
    };
    const s = statusMap[status] || { color: 'default', text: status };
    return <Tag color={s.color}>{s.text}</Tag>;
  };

  const handleRecharge = async (values) => {
    setRechargeLoading(true);
    try {
      const response = await paymentApi.rechargeAccount(values);
      
      if (response.success) {
        message.success('充值成功');
        setRechargeModalVisible(false);
        fetchPayments();
      }
    } catch (error) {
      message.error(error.message || '充值失败');
    } finally {
      setRechargeLoading(false);
    }
  };

  const columns = [
    {
      title: '支付编号',
      dataIndex: 'payment_no',
      key: 'payment_no',
      width: 200
    },
    {
      title: '支付类型',
      dataIndex: 'payment_type',
      key: 'payment_type',
      width: 120,
      render: (type) => getPaymentTypeTag(type)
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      render: (val) => <strong style={{ color: '#3f8600' }}>¥{val?.toFixed(2) || '0.00'}</strong>
    },
    {
      title: '支付方式',
      dataIndex: 'payment_method',
      key: 'payment_method',
      width: 120,
      render: (method) => (
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {getPaymentMethodIcon(method)}
          {method === 'balance' ? '余额' : 
           method === 'alipay' ? '支付宝' : 
           method === 'wechat' ? '微信' : 
           method === 'bank' ? '银行卡' : method}
        </span>
      )
    },
    {
      title: '关联账单',
      dataIndex: 'bill',
      key: 'bill',
      width: 150,
      render: (bill) => bill?.bill_no || '-'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => getStatusTag(status)
    },
    {
      title: '支付时间',
      dataIndex: 'paid_at',
      key: 'paid_at',
      width: 180,
      render: (date) => date ? dayjs(date).format('YYYY-MM-DD HH:mm:ss') : '-'
    }
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>缴费记录</h2>
      
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12}>
          <Card>
            <Statistic
              title="当前余额"
              value={user?.balance || 0}
              precision={2}
              prefix={<WalletOutlined style={{ color: '#3f8600' }} />}
              suffix="元"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12}>
          <Card 
            actions={[
              <Button 
                type="primary" 
                icon={<ReloadOutlined />}
                onClick={() => setRechargeModalVisible(true)}
              >
                充值
              </Button>
            ]}
          >
            <Statistic
              title="快捷操作"
              value="充值账户"
              prefix={<CreditCardOutlined />}
              valueStyle={{ fontSize: 16 }}
            />
          </Card>
        </Col>
      </Row>

      <Card 
        title="支付记录列表"
        extra={
          <div style={{ display: 'flex', gap: 16 }}>
            <Select
              placeholder="选择支付类型"
              style={{ width: 150 }}
              allowClear
              value={filters.payment_type || undefined}
              onChange={(val) => setFilters(prev => ({ ...prev, payment_type: val || '' }))}
            >
              <Option value="bill_payment">账单支付</Option>
              <Option value="recharge">账户充值</Option>
            </Select>
            <Select
              placeholder="选择状态"
              style={{ width: 120 }}
              allowClear
              value={filters.status || undefined}
              onChange={(val) => setFilters(prev => ({ ...prev, status: val || '' }))}
            >
              <Option value="pending">处理中</Option>
              <Option value="success">成功</Option>
              <Option value="failed">失败</Option>
            </Select>
          </div>
        }
      >
        <Table
          columns={columns}
          dataSource={payments}
          rowKey="id"
          loading={loading}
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
        title="账户充值"
        open={rechargeModalVisible}
        onCancel={() => setRechargeModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          onFinish={handleRecharge}
          layout="vertical"
        >
          <Form.Item
            name="amount"
            label="充值金额"
            rules={[
              { required: true, message: '请输入充值金额' },
              { type: 'number', min: 1, message: '充值金额必须大于等于1元' }
            ]}
          >
            <Input.Number
              style={{ width: '100%' }}
              prefix="¥"
              precision={2}
              placeholder="请输入充值金额"
              addonAfter="元"
            />
          </Form.Item>

          <Form.Item
            name="payment_method"
            label="支付方式"
            rules={[{ required: true, message: '请选择支付方式' }]}
          >
            <Select>
              <Option value="alipay">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlipayCircleOutlined style={{ fontSize: 20, color: '#1677ff' }} />
                  支付宝
                </div>
              </Option>
              <Option value="wechat">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <WechatOutlined style={{ fontSize: 20, color: '#07c160' }} />
                  微信支付
                </div>
              </Option>
            </Select>
          </Form.Item>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={rechargeLoading}
              style={{ width: '100%', height: 40 }}
            >
              确认充值
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default StudentPayments;
