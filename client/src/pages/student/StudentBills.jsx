import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Button, Modal, Form, Input, Select, message, Descriptions, Statistic, Row, Col } from 'antd';
import { PayCircleOutlined, ExclamationCircleOutlined, CheckCircleOutlined, WalletOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { billApi, paymentApi } from '../../services/api';
import useAuthStore from '../../store/authStore';

const { Option } = Select;
const { TextArea } = Input;

const StudentBills = () => {
  const [loading, setLoading] = useState(false);
  const [bills, setBills] = useState([]);
  const [summary, setSummary] = useState({});
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filters, setFilters] = useState({
    billing_cycle: '',
    status: ''
  });
  const [selectedBill, setSelectedBill] = useState(null);
  const [payModalVisible, setPayModalVisible] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
  const [form] = Form.useForm();
  const { user } = useAuthStore();

  useEffect(() => {
    fetchBills();
  }, [filters]);

  const fetchBills = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        pageSize: pagination.pageSize,
        ...filters
      };
      
      const response = await billApi.getMyBills(params);
      
      if (response.success) {
        setBills(response.data.bills);
        setSummary(response.data.summary);
        setPagination(prev => ({
          ...prev,
          total: response.data.pagination?.total || 0
        }));
      }
    } catch (error) {
      message.error('获取账单数据失败');
    } finally {
      setLoading(false);
    }
  };

  const getStatusTag = (status) => {
    const statusMap = {
      unpaid: { color: 'orange', text: '未支付', icon: <ExclamationCircleOutlined /> },
      partial_paid: { color: 'blue', text: '部分支付', icon: <PayCircleOutlined /> },
      paid: { color: 'success', text: '已支付', icon: <CheckCircleOutlined /> },
      overdue: { color: 'error', text: '已逾期', icon: <ExclamationCircleOutlined /> },
      waived: { color: 'default', text: '已减免', icon: <CheckCircleOutlined /> }
    };
    const s = statusMap[status] || { color: 'default', text: status };
    return <Tag icon={s.icon} color={s.color}>{s.text}</Tag>;
  };

  const handlePay = (bill) => {
    if (bill.status === 'paid') {
      message.info('该账单已支付');
      return;
    }
    setSelectedBill(bill);
    form.setFieldsValue({
      bill_id: bill.id,
      amount: Math.abs(bill.balance) > 0 ? Math.abs(bill.balance) : bill.total_amount,
      payment_method: 'balance'
    });
    setPayModalVisible(true);
  };

  const handlePaySubmit = async (values) => {
    setPayLoading(true);
    try {
      const response = await paymentApi.createPayment(values);
      
      if (response.success) {
        message.success('支付成功');
        setPayModalVisible(false);
        fetchBills();
      }
    } catch (error) {
      message.error(error.message || '支付失败');
    } finally {
      setPayLoading(false);
    }
  };

  const columns = [
    {
      title: '账单编号',
      dataIndex: 'bill_no',
      key: 'bill_no',
      width: 180
    },
    {
      title: '计费周期',
      dataIndex: 'billing_cycle',
      key: 'billing_cycle',
      width: 120
    },
    {
      title: '用水量',
      dataIndex: 'water_usage',
      key: 'water_usage',
      width: 100,
      render: (val) => val?.toFixed(2) || '0.00'
    },
    {
      title: '水费',
      dataIndex: 'water_charge',
      key: 'water_charge',
      width: 100,
      render: (val) => `¥${val?.toFixed(2) || '0.00'}`
    },
    {
      title: '用电量',
      dataIndex: 'electric_usage',
      key: 'electric_usage',
      width: 100,
      render: (val) => val?.toFixed(2) || '0.00'
    },
    {
      title: '电费',
      dataIndex: 'electric_charge',
      key: 'electric_charge',
      width: 100,
      render: (val) => `¥${val?.toFixed(2) || '0.00'}`
    },
    {
      title: '总金额',
      dataIndex: 'total_amount',
      key: 'total_amount',
      width: 100,
      render: (val) => <strong style={{ color: '#f5222d' }}>¥{val?.toFixed(2) || '0.00'}</strong>
    },
    {
      title: '已支付',
      dataIndex: 'paid_amount',
      key: 'paid_amount',
      width: 100,
      render: (val) => `¥${val?.toFixed(2) || '0.00'}`
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => getStatusTag(status)
    },
    {
      title: '截止日期',
      dataIndex: 'due_date',
      key: 'due_date',
      width: 120,
      render: (date) => date ? dayjs(date).format('YYYY-MM-DD') : '-'
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="primary"
          size="small"
          icon={<PayCircleOutlined />}
          onClick={() => handlePay(record)}
          disabled={record.status === 'paid' || record.status === 'waived'}
        >
          支付
        </Button>
      )
    }
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>账单管理</h2>
      
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="账户余额"
              value={user?.balance || 0}
              precision={2}
              prefix={<WalletOutlined style={{ color: '#3f8600' }} />}
              suffix="元"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="待缴金额"
              value={summary?.totalUnpaid || 0}
              precision={2}
              prefix={<ExclamationCircleOutlined style={{ color: '#cf1322' }} />}
              suffix="元"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="未结清账单"
              value={summary?.unpaidCount || 0}
              prefix={<ExclamationCircleOutlined style={{ color: '#fa8c16' }} />}
              suffix="笔"
            />
          </Card>
        </Col>
      </Row>

      <Card 
        title="账单列表"
        extra={
          <div style={{ display: 'flex', gap: 16 }}>
            <Select
              placeholder="选择状态"
              style={{ width: 150 }}
              allowClear
              value={filters.status || undefined}
              onChange={(val) => setFilters(prev => ({ ...prev, status: val || '' }))}
            >
              <Option value="unpaid">未支付</Option>
              <Option value="partial_paid">部分支付</Option>
              <Option value="paid">已支付</Option>
              <Option value="overdue">已逾期</Option>
            </Select>
            <Select
              placeholder="选择计费周期"
              style={{ width: 150 }}
              allowClear
              value={filters.billing_cycle || undefined}
              onChange={(val) => setFilters(prev => ({ ...prev, billing_cycle: val || '' }))}
            >
              {[...Array(12)].map((_, i) => {
                const cycle = dayjs().subtract(i, 'month').format('YYYY-MM');
                return <Option key={cycle} value={cycle}>{cycle}</Option>;
              })}
            </Select>
          </div>
        }
      >
        <Table
          columns={columns}
          dataSource={bills}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1400 }}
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
        title="账单支付"
        open={payModalVisible}
        onCancel={() => setPayModalVisible(false)}
        footer={null}
        width={600}
      >
        {selectedBill && (
          <div>
            <Descriptions bordered column={1} size="small" style={{ marginBottom: 24 }}>
              <Descriptions.Item label="账单编号">{selectedBill.bill_no}</Descriptions.Item>
              <Descriptions.Item label="计费周期">{selectedBill.billing_cycle}</Descriptions.Item>
              <Descriptions.Item label="总金额">¥{selectedBill.total_amount?.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="已支付">¥{selectedBill.paid_amount?.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="待支付">
                <span style={{ color: '#f5222d', fontWeight: 'bold' }}>
                  ¥{Math.abs(selectedBill.balance).toFixed(2)}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="当前账户余额">
                <span style={{ color: '#3f8600' }}>¥{user?.balance?.toFixed(2) || '0.00'}</span>
              </Descriptions.Item>
            </Descriptions>

            <Form
              form={form}
              onFinish={handlePaySubmit}
              layout="vertical"
            >
              <Form.Item
                name="bill_id"
                hidden
              >
                <Input />
              </Form.Item>

              <Form.Item
                name="payment_method"
                label="支付方式"
                rules={[{ required: true, message: '请选择支付方式' }]}
              >
                <Select>
                  <Option value="balance">余额支付</Option>
                  <Option value="alipay">支付宝</Option>
                  <Option value="wechat">微信支付</Option>
                </Select>
              </Form.Item>

              <Form.Item
                name="amount"
                label="支付金额"
                rules={[
                  { required: true, message: '请输入支付金额' },
                  { type: 'number', min: 0.01, message: '金额必须大于0' }
                ]}
              >
                <Input.Number
                  style={{ width: '100%' }}
                  prefix="¥"
                  precision={2}
                  placeholder="请输入支付金额"
                />
              </Form.Item>

              <Form.Item
                name="remark"
                label="备注"
              >
                <TextArea rows={3} placeholder="请输入备注（可选）" />
              </Form.Item>

              <Form.Item>
                <Button 
                  type="primary" 
                  htmlType="submit" 
                  loading={payLoading}
                  style={{ width: '100%', height: 40 }}
                >
                  确认支付
                </Button>
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StudentBills;
