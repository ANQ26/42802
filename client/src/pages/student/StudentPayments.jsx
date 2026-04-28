import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Card, 
  Table, 
  Tag, 
  Button, 
  Modal, 
  Form, 
  Input, 
  Select, 
  message, 
  Statistic, 
  Row, 
  Col,
  Empty,
  Spin
} from 'antd';
import { 
  ReloadOutlined, 
  CreditCardOutlined,
  WalletOutlined,
  AlipayCircleOutlined,
  WechatOutlined,
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  LoadingOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { paymentApi } from '../../services/api';
import useAuthStore from '../../store/authStore';

const { Option } = Select;

const PAYMENT_TYPES = {
  BILL_PAYMENT: {
    value: 'bill_payment',
    label: '账单支付',
    color: 'blue',
    icon: <CreditCardOutlined />
  },
  RECHARGE: {
    value: 'recharge',
    label: '账户充值',
    color: 'green',
    icon: <WalletOutlined />
  }
};

const PAYMENT_STATUSES = {
  PENDING: {
    value: 'pending',
    label: '处理中',
    color: 'orange',
    icon: <LoadingOutlined />
  },
  SUCCESS: {
    value: 'success',
    label: '成功',
    color: 'success',
    icon: <CheckCircleOutlined />
  },
  FAILED: {
    value: 'failed',
    label: '失败',
    color: 'error',
    icon: <ExclamationCircleOutlined />
  },
  REFUNDED: {
    value: 'refunded',
    label: '已退款',
    color: 'default',
    icon: <ExclamationCircleOutlined />
  }
};

const PAYMENT_METHODS = {
  BALANCE: {
    value: 'balance',
    label: '余额',
    icon: <WalletOutlined style={{ color: '#1890ff' }} />,
    color: '#1890ff'
  },
  ALIPAY: {
    value: 'alipay',
    label: '支付宝',
    icon: <AlipayCircleOutlined style={{ fontSize: 20, color: '#1677ff' }} />,
    color: '#1677ff'
  },
  WECHAT: {
    value: 'wechat',
    label: '微信支付',
    icon: <WechatOutlined style={{ fontSize: 20, color: '#07c160' }} />,
    color: '#07c160'
  },
  BANK: {
    value: 'bank',
    label: '银行卡',
    icon: <CreditCardOutlined style={{ color: '#fa8c16' }} />,
    color: '#fa8c16'
  }
};

const RECHARGE_CONFIG = {
  MIN_AMOUNT: 1,
  MAX_AMOUNT: 10000,
  STEP: 1
};

const useDebounce = (value, delay = 500) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

const buildRequestParams = (filters, pagination) => {
  const params = {
    page: pagination.current,
    pageSize: pagination.pageSize
  };

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params[key] = value;
    }
  });

  return params;
};

const handleApiError = (error, defaultMessage = '操作失败') => {
  if (!error) {
    message.error(defaultMessage);
    return;
  }

  if (error.status === 0) {
    message.error('网络连接失败，请检查网络后重试');
    return;
  }

  if (error.status === 401) {
    message.error('登录已过期，请重新登录');
    return;
  }

  if (error.status === 403) {
    message.error('没有权限执行此操作');
    return;
  }

  if (error.status === 404) {
    message.error('请求的资源不存在');
    return;
  }

  if (error.errors && Array.isArray(error.errors)) {
    const errorMessages = error.errors.map(e => e.msg || e.message).join('；');
    message.error(errorMessages || defaultMessage);
    return;
  }

  message.error(error.message || defaultMessage);
};

const StudentPayments = () => {
  const { user, isAuthenticated, setUser } = useAuthStore();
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

  const debouncedFilters = useDebounce(filters, 300);

  const fetchPayments = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }

    setLoading(true);
    try {
      const params = buildRequestParams(debouncedFilters, pagination);
      const response = await paymentApi.getMyPayments(params);
      
      if (response && response.success) {
        setPayments(response.data?.payments || []);
        setPagination(prev => ({
          ...prev,
          total: response.data?.pagination?.total || 0
        }));
      } else {
        handleApiError(response, '获取支付记录失败');
      }
    } catch (error) {
      handleApiError(error, '获取支付记录失败');
    } finally {
      setLoading(false);
    }
  }, [debouncedFilters, pagination, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    fetchPayments();
  }, [debouncedFilters, pagination.current, pagination.pageSize, fetchPayments, isAuthenticated]);

  const getPaymentTypeTag = useCallback((type) => {
    const found = Object.values(PAYMENT_TYPES).find(t => t.value === type);
    if (found) {
      return <Tag icon={found.icon} color={found.color}>{found.label}</Tag>;
    }
    return <Tag color="default">{type}</Tag>;
  }, []);

  const getPaymentMethodDisplay = useCallback((method) => {
    const found = Object.values(PAYMENT_METHODS).find(m => m.value === method);
    if (found) {
      return (
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {found.icon}
          <span>{found.label}</span>
        </span>
      );
    }
    return method;
  }, []);

  const getStatusTag = useCallback((status) => {
    const found = Object.values(PAYMENT_STATUSES).find(s => s.value === status);
    if (found) {
      return <Tag icon={found.icon} color={found.color}>{found.label}</Tag>;
    }
    return <Tag color="default">{status}</Tag>;
  }, []);

  const handleRecharge = useCallback(async (values) => {
    const { amount } = values;
    
    if (amount < RECHARGE_CONFIG.MIN_AMOUNT) {
      message.error(`充值金额不能低于 ${RECHARGE_CONFIG.MIN_AMOUNT} 元`);
      return;
    }
    
    if (amount > RECHARGE_CONFIG.MAX_AMOUNT) {
      message.error(`充值金额不能超过 ${RECHARGE_CONFIG.MAX_AMOUNT} 元`);
      return;
    }

    setRechargeLoading(true);
    try {
      const response = await paymentApi.rechargeAccount(values);
      
      if (response && response.success) {
        message.success('充值成功');
        
        if (response.data?.newBalance !== undefined && user) {
          setUser({
            ...user,
            balance: response.data.newBalance
          });
        }

        setRechargeModalVisible(false);
        form.resetFields();
        
        fetchPayments();
      } else {
        handleApiError(response, '充值失败');
      }
    } catch (error) {
      handleApiError(error, '充值失败');
    } finally {
      setRechargeLoading(false);
    }
  }, [user, setUser, form, fetchPayments]);

  const handleRechargeModalCancel = useCallback(() => {
    setRechargeModalVisible(false);
    form.resetFields();
  }, [form]);

  const handleFilterChange = useCallback((key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || ''
    }));
    setPagination(prev => ({
      ...prev,
      current: 1
    }));
  }, []);

  const handleTableChange = useCallback((newPagination) => {
    setPagination(newPagination);
  }, []);

  const columns = useMemo(() => [
    {
      title: '支付编号',
      dataIndex: 'payment_no',
      key: 'payment_no',
      width: 200,
      ellipsis: true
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
      render: (val) => (
        <strong style={{ color: '#3f8600' }}>
          ¥{val !== undefined && val !== null ? val.toFixed(2) : '0.00'}
        </strong>
      )
    },
    {
      title: '支付方式',
      dataIndex: 'payment_method',
      key: 'payment_method',
      width: 140,
      render: (method) => getPaymentMethodDisplay(method)
    },
    {
      title: '关联账单',
      dataIndex: 'bill',
      key: 'bill',
      width: 150,
      render: (bill) => bill?.bill_no || '-',
      ellipsis: true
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
      render: (date) => date ? dayjs(date).format('YYYY-MM-DD HH:mm:ss') : '-',
      responsive: ['md']
    }
  ], [getPaymentTypeTag, getPaymentMethodDisplay, getStatusTag]);

  const paymentTypeOptions = useMemo(() => 
    Object.values(PAYMENT_TYPES).map(t => (
      <Option key={t.value} value={t.value}>{t.label}</Option>
    )), []);

  const statusOptions = useMemo(() => 
    Object.values(PAYMENT_STATUSES).map(s => (
      <Option key={s.value} value={s.value}>{s.label}</Option>
    )), []);

  const paymentMethodOptions = useMemo(() => [
    <Option key={PAYMENT_METHODS.ALIPAY.value} value={PAYMENT_METHODS.ALIPAY.value}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {PAYMENT_METHODS.ALIPAY.icon}
        <span>{PAYMENT_METHODS.ALIPAY.label}</span>
      </div>
    </Option>,
    <Option key={PAYMENT_METHODS.WECHAT.value} value={PAYMENT_METHODS.WECHAT.value}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {PAYMENT_METHODS.WECHAT.icon}
        <span>{PAYMENT_METHODS.WECHAT.label}</span>
      </div>
    </Option>
  ], []);

  if (!isAuthenticated) {
    return (
      <div style={{ padding: 50, textAlign: 'center' }}>
        <Empty description="请先登录" />
        <Button 
          type="primary" 
          onClick={() => window.location.href = '/login'}
          style={{ marginTop: 16 }}
        >
          去登录
        </Button>
      </div>
    );
  }

  return (
    <div style={{ padding: '0 0 24px 0' }}>
      <h2 style={{ marginBottom: 24, fontSize: 20 }}>缴费记录</h2>
      
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12}>
          <Card>
            <Statistic
              title="当前余额"
              value={user?.balance || 0}
              precision={2}
              prefix={<WalletOutlined style={{ color: '#3f8600' }} />}
              suffix="元"
              valueStyle={{ color: '#3f8600' }}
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
                loading={rechargeLoading}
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
          <div style={{ 
            display: 'flex', 
            gap: 16, 
            flexWrap: 'wrap',
            justifyContent: 'flex-end'
          }}>
            <Select
              placeholder="选择支付类型"
              style={{ width: 150, minWidth: 120 }}
              allowClear
              value={filters.payment_type || undefined}
              onChange={(val) => handleFilterChange('payment_type', val)}
            >
              {paymentTypeOptions}
            </Select>
            <Select
              placeholder="选择状态"
              style={{ width: 120, minWidth: 100 }}
              allowClear
              value={filters.status || undefined}
              onChange={(val) => handleFilterChange('status', val)}
            >
              {statusOptions}
            </Select>
          </div>
        }
      >
        <Spin spinning={loading}>
          {!loading && payments.length === 0 ? (
            <Empty description="暂无支付记录" style={{ padding: 40 }} />
          ) : (
            <Table
              columns={columns}
              dataSource={payments}
              rowKey="payment_no"
              loading={loading}
              scroll={{ x: 800 }}
              pagination={{
                ...pagination,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total) => `共 ${total} 条`,
                pageSizeOptions: ['10', '20', '50', '100']
              }}
              onChange={handleTableChange}
            />
          )}
        </Spin>
      </Card>

      <Modal
        title="账户充值"
        open={rechargeModalVisible}
        onCancel={handleRechargeModalCancel}
        footer={null}
        width={500}
        destroyOnClose
        maskClosable={false}
      >
        <Form
          form={form}
          onFinish={handleRecharge}
          layout="vertical"
          initialValues={{
            payment_method: PAYMENT_METHODS.ALIPAY.value
          }}
        >
          <Form.Item
            name="amount"
            label={`充值金额 (${RECHARGE_CONFIG.MIN_AMOUNT}-${RECHARGE_CONFIG.MAX_AMOUNT} 元)`}
            rules={[
              { required: true, message: '请输入充值金额' },
              { 
                type: 'number', 
                min: RECHARGE_CONFIG.MIN_AMOUNT, 
                max: RECHARGE_CONFIG.MAX_AMOUNT,
                message: `充值金额必须在 ${RECHARGE_CONFIG.MIN_AMOUNT} 到 ${RECHARGE_CONFIG.MAX_AMOUNT} 元之间` 
              }
            ]}
          >
            <Input.Number
              style={{ width: '100%' }}
              prefix="¥"
              precision={2}
              min={RECHARGE_CONFIG.MIN_AMOUNT}
              max={RECHARGE_CONFIG.MAX_AMOUNT}
              step={RECHARGE_CONFIG.STEP}
              placeholder="请输入充值金额"
              addonAfter="元"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="payment_method"
            label="支付方式"
            rules={[{ required: true, message: '请选择支付方式' }]}
          >
            <Select size="large">
              {paymentMethodOptions}
            </Select>
          </Form.Item>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={rechargeLoading}
              style={{ width: '100%', height: 44, fontSize: 16 }}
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
