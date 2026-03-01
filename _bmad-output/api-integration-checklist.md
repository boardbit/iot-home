# API 接口清单核对表

**生成时间**: 2026-03-01

## 接口对照表

### 认证接口

| 接口 | 前端调用 | 后端路由 | 方法 | 状态 |
|------|---------|---------|------|------|
| 登录 | POST /v1/auth/login | /api/v1/auth/login | POST | ✅ |
| 登出 | POST /v1/auth/logout | /api/v1/auth/logout | POST | ✅ |
| 当前用户 | GET /v1/auth/me | /api/v1/auth/me | GET | ✅ |

### 设备管理

| 接口 | 前端调用 | 后端路由 | 方法 | 状态 |
|------|---------|---------|------|------|
| 设备列表 | GET /v1/devices | /api/v1/devices | GET | ✅ |
| 创建设备 | POST /v1/devices | /api/v1/devices | POST | ✅ |
| 设备详情 | GET /v1/devices/${id} | /api/v1/devices/[id] | GET | ✅ |
| 更新设备 | PUT /v1/devices/${id} | /api/v1/devices/[id] | PUT | ✅ |
| 删除设备 | DELETE /v1/devices/${id} | /api/v1/devices/[id] | DELETE | ✅ |
| 传感器分组 | GET /v1/devices/${id}/groups | /api/v1/devices/[id]/groups | GET | ✅ |

### 用户管理

| 接口 | 前端调用 | 后端路由 | 方法 | 状态 |
|------|---------|---------|------|------|
| 用户列表 | GET /v1/users | /api/v1/users | GET | ✅ |
| 创建用户 | POST /v1/users | /api/v1/users | POST | ✅ |
| 用户详情 | GET /v1/users/${id} | /api/v1/users/[id] | GET | ✅ |
| 更新用户 | PUT /v1/users/${id} | /api/v1/users/[id] | PUT | ✅ |
| 删除用户 | DELETE /v1/users/${id} | /api/v1/users/[id] | DELETE | ✅ |

### 告警管理

| 接口 | 前端调用 | 后端路由 | 方法 | 状态 |
|------|---------|---------|------|------|
| 告警列表 | GET /v1/alarms | /api/v1/alarms | GET | ✅ |
| 告警详情 | GET /v1/alarms/${id} | /api/v1/alarms/[id] | GET | ✅ |
| 确认告警 | POST /v1/alarms/${id}/ack | /api/v1/alarms/[id]/ack | POST | ✅ |

### 历史数据

| 接口 | 前端调用 | 后端路由 | 方法 | 状态 |
|------|---------|---------|------|------|
| 遥测数据 | GET /v1/telemetry | /api/v1/telemetry | GET | ✅ |

## 核对结果

✅ **所有接口路径一致**

### 注意事项

1. 路径参数命名: 前端使用 `${id}`，后端使用 `[id]`（Next.js 动态路由语法）
2. 所有接口均通过 `/api` 前缀访问（Vite 代理配置）
3. 认证接口不需要 Token，其他接口需要 Authorization Header
