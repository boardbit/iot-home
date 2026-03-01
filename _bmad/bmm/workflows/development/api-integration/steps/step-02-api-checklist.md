# 步骤 2: API 接口清单核对

## 目标
确保前后端对接口定义达成一致。

## 核对清单

### 2.1 接口文档对比

对比前端 api.js 和后端 route 文件：

| 接口 | 前端调用 | 后端路由 | 状态 |
|------|---------|---------|------|
| 登录 | POST /api/v1/auth/login | /api/v1/auth/login | ✅ |
| 获取设备 | GET /api/v1/devices | /api/v1/devices | ✅ |
| 创建设备 | POST /api/v1/devices | /api/v1/devices | ✅ |
| 更新设备 | PUT /api/v1/devices/:id | /api/v1/devices/[id] | ✅ |
| 删除设备 | DELETE /api/v1/devices/:id | /api/v1/devices/[id] | ✅ |

### 2.2 HTTP 方法检查

- [ ] GET 用于获取数据
- [ ] POST 用于创建资源
- [ ] PUT/PATCH 用于更新资源
- [ ] DELETE 用于删除资源

### 2.3 路径参数一致性

检查前后端路径参数命名是否一致：
- 前端: `/api/v1/devices/${id}`
- 后端: `/api/v1/devices/[id]`

### 2.4 查询参数检查

```javascript
// 前端调用
api.get('/v1/devices', { 
  params: { page: 1, pageSize: 10, status: 'online' }
})

// 后端接收
const { page, pageSize, status } = searchParams;
```

## 输出

- [ ] API 接口对照表
- [ ] 不一致问题列表

## 下一步

进入 [步骤 3: 数据格式验证](step-03-data-validation.md)
