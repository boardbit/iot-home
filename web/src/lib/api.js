import axios from 'axios';

// 创建 Axios 实例
const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL) || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    // 添加认证 token
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 响应拦截器
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const { response } = error;

    if (response) {
      // 处理特定状态码
      switch (response.status) {
        case 401:
          // 未授权，清除 token 并跳转登录
          localStorage.removeItem('token');
          window.location.href = '/login';
          break;
        case 403:
          console.error('没有权限访问该资源');
          break;
        case 404:
          console.error('请求的资源不存在');
          break;
        case 500:
          console.error('服务器内部错误');
          break;
        default:
          console.error(response.data?.message || '请求失败');
      }
    } else {
      console.error('网络错误，请检查网络连接');
    }

    return Promise.reject(error);
  }
);

// 创建通用请求函数
function request(method, url, data) {
  const config = data ? { data } : {};
  return api.request({ method, url, ...config });
}

export const deviceApi = {
  // 获取设备列表
  getDevices: (params) =>
    api.get('/v1/devices', { params }).then(r => r),

  // 获取设备详情
  getDevice: (id) => 
    api.get(`/v1/devices/${id}`).then(r => r),

  // 注册设备
  createDevice: (data) =>
    request('POST', '/v1/devices', data),

  // 更新设备
  updateDevice: (id, data) =>
    request('PUT', `/v1/devices/${id}`, data),

  // 删除设备
  deleteDevice: (id) =>
    request('DELETE', `/v1/devices/${id}`),

  // 更新配置
  updateConfig: (id, config) =>
    request('POST', `/v1/devices/${id}/config`, config),

  // === 传感器分组管理 ===
  
  // 获取传感器分组列表
  getSensorGroups: (deviceId) =>
    api.get(`/v1/devices/${deviceId}/groups`).then(r => r),

  // 添加传感器分组
  addSensorGroup: (deviceId, data) =>
    request('POST', `/v1/devices/${deviceId}/groups`, data),

  // 更新传感器分组
  updateSensorGroup: (deviceId, groupId, data) =>
    request('PUT', `/v1/devices/${deviceId}/groups/${groupId}`, data),

  // 删除传感器分组
  deleteSensorGroup: (deviceId, groupId) =>
    request('DELETE', `/v1/devices/${deviceId}/groups/${groupId}`),
};

// ==================== 认证 API ====================

export const authApi = {
  // 登录
  login: (data) =>
    request('POST', '/v1/auth/login', data),

  // 登出
  logout: () =>
    request('POST', '/v1/auth/logout'),

  // 获取当前用户信息
  getCurrentUser: () =>
    api.get('/v1/auth/me').then(r => r),

  // 修改密码
  changePassword: (data) =>
    request('POST', '/v1/auth/change-password', data),
};

// ==================== 用户管理 API ====================

export const userApi = {
  // 获取用户列表
  getUsers: (params) =>
    api.get('/v1/users', { params })
      .then(r => r),

  // 获取单个用户
  getUser: (id) =>
    api.get(`/v1/users/${id}`).then(r => r),

  // 创建用户
  createUser: (data) =>
    request('POST', '/v1/users', data),

  // 更新用户
  updateUser: (id, data) =>
    request('PUT', `/v1/users/${id}`, data),

  // 删除用户（软删除）
  deleteUser: (id) =>
    request('DELETE', `/v1/users/${id}`),

  // 重置密码
  resetPassword: (id, newPassword) =>
    request('POST', `/v1/users/${id}/reset-password`, { newPassword }),
};

// ==================== 角色管理 API ====================

export const roleApi = {
  // 获取角色列表
  getRoles: () =>
    api.get('/v1/roles').then(r => r),

  // 获取角色详情
  getRole: (id) =>
    api.get(`/v1/roles/${id}`).then(r => r),
};

export default api;
