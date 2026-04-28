import React, { useState, useEffect } from 'react';
import { Card, List, Tag, Button, Modal, Descriptions, message, Badge, Empty } from 'antd';
import { 
  BellOutlined, 
  ExclamationCircleOutlined,
  ThunderboltOutlined,
  WarningOutlined,
  MessageOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { notificationApi } from '../../services/api';

const StudentNotifications = () => {
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, [pagination.current, pagination.pageSize]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        pageSize: pagination.pageSize
      };
      
      const response = await notificationApi.getMyNotifications(params);
      
      if (response.success) {
        setNotifications(response.data.notifications);
        setPagination(prev => ({
          ...prev,
          total: response.data.pagination?.total || 0
        }));
      }
    } catch (error) {
      message.error('获取通知数据失败');
    } finally {
      setLoading(false);
    }
  };

  const getTypeIcon = (type) => {
    const iconMap = {
      notice: <MessageOutlined style={{ color: '#1890ff' }} />,
      water_cut: <ExclamationCircleOutlined style={{ color: '#13c2c2' }} />,
      power_cut: <ThunderboltOutlined style={{ color: '#fa8c16' }} />,
      reminder: <WarningOutlined style={{ color: '#faad14' }} />,
      system: <BellOutlined style={{ color: '#722ed1' }} />
    };
    return iconMap[type] || <BellOutlined />;
  };

  const getTypeTag = (type) => {
    const typeMap = {
      notice: { color: 'blue', text: '公告' },
      water_cut: { color: 'cyan', text: '停水通知' },
      power_cut: { color: 'orange', text: '停电通知' },
      reminder: { color: 'gold', text: '提醒' },
      system: { color: 'purple', text: '系统消息' }
    };
    const t = typeMap[type] || { color: 'default', text: type };
    return <Tag color={t.color}>{t.text}</Tag>;
  };

  const handleViewDetail = async (record) => {
    try {
      const response = await notificationApi.getNotificationById(record.id);
      if (response.success) {
        setSelectedNotification(response.data);
        setDetailModalVisible(true);
      }
    } catch (error) {
      message.error('获取通知详情失败');
    }
  };

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>通知公告</h2>
      
      <Card>
        <List
          loading={loading}
          itemLayout="vertical"
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`
          }}
          dataSource={notifications}
          renderItem={(item) => (
            <List.Item
              actions={[
                <Button 
                  type="link" 
                  onClick={() => handleViewDetail(item)}
                >
                  查看详情
                </Button>
              ]}
              extra={
                <div style={{ textAlign: 'right' }}>
                  <div>{getTypeTag(item.notification_type)}</div>
                  {item.is_important && (
                    <Badge dot style={{ backgroundColor: '#ff4d4f', marginTop: 8 }}>
                      <Tag color="red" style={{ marginTop: 8 }}>重要</Tag>
                    </Badge>
                  )}
                </div>
              }
            >
              <List.Item.Meta
                avatar={getTypeIcon(item.notification_type)}
                title={
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {item.is_top && <Tag color="red">置顶</Tag>}
                    {item.is_important && <Tag color="orange">重要</Tag>}
                    <span>{item.title}</span>
                  </div>
                }
                description={
                  <div>
                    <p style={{ color: '#666', marginTop: 8 }}>
                      {item.content?.substring(0, 100)}{item.content?.length > 100 ? '...' : ''}
                    </p>
                    <p style={{ color: '#999', fontSize: 12, marginTop: 8 }}>
                      发布时间：{dayjs(item.publish_date).format('YYYY-MM-DD HH:mm')}
                      {item.expire_date && ` | 过期时间：${dayjs(item.expire_date).format('YYYY-MM-DD')}`}
                    </p>
                  </div>
                }
              />
            </List.Item>
          )}
        />
      </Card>

      <Modal
        title={selectedNotification?.title}
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={null}
        width={700}
      >
        {selectedNotification && (
          <div>
            <div style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
              {getTypeTag(selectedNotification.notification_type)}
              {selectedNotification.is_important && <Tag color="red">重要</Tag>}
              {selectedNotification.is_top && <Tag color="blue">置顶</Tag>}
            </div>
            
            <Descriptions column={2} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="发布时间">
                {dayjs(selectedNotification.publish_date).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="浏览次数">
                {selectedNotification.view_count || 0}
              </Descriptions.Item>
              <Descriptions.Item label="发布人">
                {selectedNotification.creator?.name || '系统'}
              </Descriptions.Item>
              <Descriptions.Item label="过期时间">
                {selectedNotification.expire_date 
                  ? dayjs(selectedNotification.expire_date).format('YYYY-MM-DD')
                  : '无'}
              </Descriptions.Item>
            </Descriptions>

            <Card size="small" title="通知内容">
              <div style={{ lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
                {selectedNotification.content}
              </div>
            </Card>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StudentNotifications;
