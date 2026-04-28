import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Button, Modal, Form, Input, Select, Rate, message, Descriptions, Statistic, Row, Col, Upload } from 'antd';
import { 
  PlusOutlined, 
  ToolOutlined,
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  LoadingOutlined,
  UploadOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { repairApi } from '../../services/api';

const { Option } = Select;
const { TextArea } = Input;

const StudentRepairs = () => {
  const [loading, setLoading] = useState(false);
  const [repairs, setRepairs] = useState([]);
  const [summary, setSummary] = useState({});
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filters, setFilters] = useState({
    status: '',
    repair_type: ''
  });
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [selectedRepair, setSelectedRepair] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [form] = Form.useForm();
  const [reviewForm] = Form.useForm();

  useEffect(() => {
    fetchRepairs();
  }, [filters]);

  const fetchRepairs = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        pageSize: pagination.pageSize,
        ...filters
      };
      
      const response = await repairApi.getMyRepairs(params);
      
      if (response.success) {
        setRepairs(response.data.repairs);
        setSummary(response.data.summary);
        setPagination(prev => ({
          ...prev,
          total: response.data.pagination?.total || 0
        }));
      }
    } catch (error) {
      message.error('获取报修数据失败');
    } finally {
      setLoading(false);
    }
  };

  const getStatusTag = (status) => {
    const statusMap = {
      pending: { color: 'orange', text: '待处理', icon: <ExclamationCircleOutlined /> },
      assigned: { color: 'blue', text: '已派单', icon: <CheckCircleOutlined /> },
      in_progress: { color: 'processing', text: '维修中', icon: <LoadingOutlined /> },
      completed: { color: 'success', text: '已完成', icon: <CheckCircleOutlined /> },
      cancelled: { color: 'default', text: '已取消', icon: <ExclamationCircleOutlined /> }
    };
    const s = statusMap[status] || { color: 'default', text: status };
    return <Tag icon={s.icon} color={s.color}>{s.text}</Tag>;
  };

  const getTypeTag = (type) => {
    const typeMap = {
      water: { color: 'blue', text: '水电' },
      electric: { color: 'orange', text: '电力' },
      other: { color: 'default', text: '其他' }
    };
    const t = typeMap[type] || { color: 'default', text: type };
    return <Tag color={t.color}>{t.text}</Tag>;
  };

  const getPriorityTag = (priority) => {
    const priorityMap = {
      low: { color: 'default', text: '低' },
      medium: { color: 'blue', text: '中' },
      high: { color: 'orange', text: '高' },
      urgent: { color: 'red', text: '紧急' }
    };
    const p = priorityMap[priority] || { color: 'default', text: priority };
    return <Tag color={p.color}>{p.text}</Tag>;
  };

  const handleCreate = async (values) => {
    setSubmitLoading(true);
    try {
      const response = await repairApi.createRepair(values);
      
      if (response.success) {
        message.success('报修提交成功');
        setCreateModalVisible(false);
        form.resetFields();
        fetchRepairs();
      }
    } catch (error) {
      message.error(error.message || '提交失败');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleViewDetail = (record) => {
    setSelectedRepair(record);
    setDetailModalVisible(true);
  };

  const handleReview = (record) => {
    setSelectedRepair(record);
    reviewForm.setFieldsValue({
      rating: 5,
      comment: ''
    });
    setReviewModalVisible(true);
  };

  const handleSubmitReview = async (values) => {
    setReviewLoading(true);
    try {
      const response = await repairApi.submitReview(selectedRepair.id, values);
      
      if (response.success) {
        message.success('评价提交成功');
        setReviewModalVisible(false);
        fetchRepairs();
      }
    } catch (error) {
      message.error(error.message || '提交失败');
    } finally {
      setReviewLoading(false);
    }
  };

  const columns = [
    {
      title: '报修编号',
      dataIndex: 'repair_no',
      key: 'repair_no',
      width: 150
    },
    {
      title: '类型',
      dataIndex: 'repair_type',
      key: 'repair_type',
      width: 80,
      render: (type) => getTypeTag(type)
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      width: 200,
      ellipsis: true
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: 80,
      render: (priority) => getPriorityTag(priority)
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => getStatusTag(status)
    },
    {
      title: '维修人员',
      dataIndex: 'assigned_user',
      key: 'assigned_user',
      width: 100,
      render: (user) => user?.name || '-'
    },
    {
      title: '提交时间',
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
        <div style={{ display: 'flex', gap: 8 }}>
          <Button 
            type="link" 
            size="small"
            onClick={() => handleViewDetail(record)}
          >
            详情
          </Button>
          {record.status === 'completed' && !record.rating && (
            <Button 
              type="primary" 
              size="small"
              onClick={() => handleReview(record)}
            >
              评价
            </Button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>报修管理</h2>
      
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="待处理"
              value={summary?.pendingCount || 0}
              prefix={<ExclamationCircleOutlined style={{ color: '#fa8c16' }} />}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="处理中"
              value={summary?.inProgressCount || 0}
              prefix={<LoadingOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="已完成"
              value={summary?.completedCount || 0}
              prefix={<CheckCircleOutlined style={{ color: '#3f8600' }} />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
      </Row>

      <Card 
        title="报修列表"
        extra={
          <div style={{ display: 'flex', gap: 16 }}>
            <Select
              placeholder="选择类型"
              style={{ width: 120 }}
              allowClear
              value={filters.repair_type || undefined}
              onChange={(val) => setFilters(prev => ({ ...prev, repair_type: val || '' }))}
            >
              <Option value="water">水电</Option>
              <Option value="electric">电力</Option>
              <Option value="other">其他</Option>
            </Select>
            <Select
              placeholder="选择状态"
              style={{ width: 120 }}
              allowClear
              value={filters.status || undefined}
              onChange={(val) => setFilters(prev => ({ ...prev, status: val || '' }))}
            >
              <Option value="pending">待处理</Option>
              <Option value="assigned">已派单</Option>
              <Option value="in_progress">维修中</Option>
              <Option value="completed">已完成</Option>
            </Select>
            <Button 
              type="primary" 
              icon={<PlusOutlined />}
              onClick={() => setCreateModalVisible(true)}
            >
              提交报修
            </Button>
          </div>
        }
      >
        <Table
          columns={columns}
          dataSource={repairs}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1100 }}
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
        title="提交报修"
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
          <Form.Item
            name="repair_type"
            label="报修类型"
            rules={[{ required: true, message: '请选择报修类型' }]}
          >
            <Select placeholder="请选择报修类型">
              <Option value="water">水电故障</Option>
              <Option value="electric">电力故障</Option>
              <Option value="other">其他故障</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="title"
            label="报修标题"
            rules={[
              { required: true, message: '请输入报修标题' },
              { max: 100, message: '标题不能超过100个字符' }
            ]}
          >
            <Input placeholder="简要描述问题，如：水龙头漏水" />
          </Form.Item>

          <Form.Item
            name="description"
            label="详细描述"
            rules={[
              { required: true, message: '请输入详细描述' },
              { max: 500, message: '描述不能超过500个字符' }
            ]}
          >
            <TextArea 
              rows={4} 
              placeholder="详细描述问题情况，包括位置、现象等" 
            />
          </Form.Item>

          <Form.Item
            name="contact_phone"
            label="联系电话"
            rules={[
              { required: true, message: '请输入联系电话' },
              { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号' }
            ]}
          >
            <Input placeholder="请输入您的联系电话" />
          </Form.Item>

          <Form.Item
            name="priority"
            label="紧急程度"
            rules={[{ required: true, message: '请选择紧急程度' }]}
          >
            <Select placeholder="请选择紧急程度">
              <Option value="low">低</Option>
              <Option value="medium">中</Option>
              <Option value="high">高</Option>
              <Option value="urgent">紧急</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="images"
            label="上传图片（可选）"
          >
            <Upload
              listType="picture"
              maxCount={3}
              beforeUpload={() => false}
            >
              <Button icon={<UploadOutlined />}>上传图片</Button>
            </Upload>
          </Form.Item>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={submitLoading}
              style={{ width: '100%', height: 40 }}
            >
              提交报修
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="报修详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={null}
        width={700}
      >
        {selectedRepair && (
          <div>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="报修编号">{selectedRepair.repair_no}</Descriptions.Item>
              <Descriptions.Item label="类型">
                {getTypeTag(selectedRepair.repair_type)}
              </Descriptions.Item>
              <Descriptions.Item label="标题">{selectedRepair.title}</Descriptions.Item>
              <Descriptions.Item label="详细描述">{selectedRepair.description}</Descriptions.Item>
              <Descriptions.Item label="优先级">
                {getPriorityTag(selectedRepair.priority)}
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                {getStatusTag(selectedRepair.status)}
              </Descriptions.Item>
              <Descriptions.Item label="联系电话">{selectedRepair.contact_phone || '-'}</Descriptions.Item>
              <Descriptions.Item label="维修人员">
                {selectedRepair.assigned_user?.name || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="预计维修时间">
                {selectedRepair.estimated_time || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="实际开始时间">
                {selectedRepair.actual_start_time ? dayjs(selectedRepair.actual_start_time).format('YYYY-MM-DD HH:mm') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="实际完成时间">
                {selectedRepair.actual_end_time ? dayjs(selectedRepair.actual_end_time).format('YYYY-MM-DD HH:mm') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="维修备注">{selectedRepair.repair_remark || '-'}</Descriptions.Item>
              <Descriptions.Item label="评分">
                {selectedRepair.rating ? (
                  <div>
                    <Rate disabled value={selectedRepair.rating} />
                    <span style={{ marginLeft: 8 }}>{selectedRepair.rating}分</span>
                  </div>
                ) : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="评价内容">{selectedRepair.comment || '-'}</Descriptions.Item>
              <Descriptions.Item label="提交时间">
                {selectedRepair.created_at ? dayjs(selectedRepair.created_at).format('YYYY-MM-DD HH:mm') : '-'}
              </Descriptions.Item>
            </Descriptions>
          </div>
        )}
      </Modal>

      <Modal
        title="评价维修服务"
        open={reviewModalVisible}
        onCancel={() => setReviewModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form
          form={reviewForm}
          onFinish={handleSubmitReview}
          layout="vertical"
        >
          <Form.Item
            name="rating"
            label="评分"
            rules={[{ required: true, message: '请给出评分' }]}
          >
            <Rate />
          </Form.Item>

          <Form.Item
            name="comment"
            label="评价内容"
          >
            <TextArea 
              rows={4} 
              placeholder="请输入您的评价（可选）" 
            />
          </Form.Item>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={reviewLoading}
              style={{ width: '100%', height: 40 }}
            >
              提交评价
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default StudentRepairs;
