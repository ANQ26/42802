import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      
      if (status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }

      return Promise.reject({
        status,
        message: data?.message || '请求失败',
        errors: data?.errors
      });
    } else if (error.request) {
      return Promise.reject({
        status: 0,
        message: '网络连接失败，请检查网络'
      });
    } else {
      return Promise.reject({
        status: -1,
        message: '请求配置错误'
      });
    }
  }
);

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getCurrentUser: () => api.get('/auth/me'),
  changePassword: (data) => api.put('/auth/change-password', data)
};

export const userApi = {
  getUsers: (params) => api.get('/users', { params }),
  getUserById: (id) => api.get(`/users/${id}`),
  getMyProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  createUser: (data) => api.post('/users', data),
  updateUser: (id, data) => api.put(`/users/${id}`, data),
  deleteUser: (id) => api.delete(`/users/${id}`)
};

export const buildingApi = {
  getBuildings: (params) => api.get('/buildings', { params }),
  getBuildingById: (id) => api.get(`/buildings/${id}`),
  getBuildingStats: (id) => api.get(`/buildings/${id}/stats`),
  createBuilding: (data) => api.post('/buildings', data),
  updateBuilding: (id, data) => api.put(`/buildings/${id}`, data),
  deleteBuilding: (id) => api.delete(`/buildings/${id}`)
};

export const roomApi = {
  getRooms: (params) => api.get('/rooms', { params }),
  getRoomById: (id) => api.get(`/rooms/${id}`),
  getAvailableRooms: (params) => api.get('/rooms/available', { params }),
  createRoom: (data) => api.post('/rooms', data),
  updateRoom: (id, data) => api.put(`/rooms/${id}`, data),
  deleteRoom: (id) => api.delete(`/rooms/${id}`)
};

export const meterApi = {
  getMeters: (params) => api.get('/meters', { params }),
  getMeterById: (id) => api.get(`/meters/${id}`),
  getMetersByRoom: (roomId) => api.get(`/meters/room/${roomId}`),
  createMeter: (data) => api.post('/meters', data),
  updateMeter: (id, data) => api.put(`/meters/${id}`, data),
  deleteMeter: (id) => api.delete(`/meters/${id}`)
};

export const usageApi = {
  getUsages: (params) => api.get('/usages', { params }),
  getUsageById: (id) => api.get(`/usages/${id}`),
  getMyUsage: (params) => api.get('/usages/my', { params }),
  getUsageSummary: (params) => api.get('/usages/summary', { params }),
  createUsage: (data) => api.post('/usages', data),
  batchCreateUsage: (data) => api.post('/usages/batch', data),
  updateUsage: (id, data) => api.put(`/usages/${id}`, data)
};

export const tariffApi = {
  getTariffs: (params) => api.get('/tariffs', { params }),
  getTariffById: (id) => api.get(`/tariffs/${id}`),
  getActiveTariffs: (params) => api.get('/tariffs/active', { params }),
  getDefaultTariff: (type) => api.get(`/tariffs/default/${type}`),
  createTariff: (data) => api.post('/tariffs', data),
  updateTariff: (id, data) => api.put(`/tariffs/${id}`, data),
  deleteTariff: (id) => api.delete(`/tariffs/${id}`)
};

export const billApi = {
  getBills: (params) => api.get('/bills', { params }),
  getBillById: (id) => api.get(`/bills/${id}`),
  getMyBills: (params) => api.get('/bills/my', { params }),
  getBillStats: (params) => api.get('/bills/stats', { params }),
  createBill: (data) => api.post('/bills', data),
  batchGenerateBills: (data) => api.post('/bills/batch-generate', data),
  updateBill: (id, data) => api.put(`/bills/${id}`, data)
};

export const paymentApi = {
  getPayments: (params) => api.get('/payments', { params }),
  getPaymentById: (id) => api.get(`/payments/${id}`),
  getMyPayments: (params) => api.get('/payments/my', { params }),
  getPaymentStats: (params) => api.get('/payments/stats', { params }),
  createPayment: (data) => api.post('/payments', data),
  rechargeAccount: (data) => api.post('/payments/recharge', data)
};

export const repairApi = {
  getRepairs: (params) => api.get('/repairs', { params }),
  getRepairById: (id) => api.get(`/repairs/${id}`),
  getMyRepairs: (params) => api.get('/repairs/my', { params }),
  getRepairStats: (params) => api.get('/repairs/stats', { params }),
  createRepair: (data) => api.post('/repairs', data),
  assignRepair: (id, data) => api.put(`/repairs/${id}/assign`, data),
  updateRepairStatus: (id, data) => api.put(`/repairs/${id}/status`, data),
  submitReview: (id, data) => api.post(`/repairs/${id}/review`, data)
};

export const notificationApi = {
  getNotifications: (params) => api.get('/notifications', { params }),
  getNotificationById: (id) => api.get(`/notifications/${id}`),
  getMyNotifications: (params) => api.get('/notifications/my', { params }),
  createNotification: (data) => api.post('/notifications', data),
  updateNotification: (id, data) => api.put(`/notifications/${id}`, data),
  publishNotification: (id) => api.put(`/notifications/${id}/publish`),
  deleteNotification: (id) => api.delete(`/notifications/${id}`)
};

export const systemLogApi = {
  getLogs: (params) => api.get('/logs', { params }),
  getLogById: (id) => api.get(`/logs/${id}`),
  getLogStats: (params) => api.get('/logs/stats', { params }),
  cleanOldLogs: (params) => api.delete('/logs/clean', { params })
};

export const statsApi = {
  getDashboardStats: (params) => api.get('/stats/dashboard', { params }),
  getUsageTrends: (params) => api.get('/stats/usage-trends', { params }),
  getBuildingRanking: (params) => api.get('/stats/building-ranking', { params }),
  getFinancialStats: (params) => api.get('/stats/financial', { params }),
  getAbnormalUsages: (params) => api.get('/stats/abnormal-usages', { params })
};

export default api;
