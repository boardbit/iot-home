# 步骤 3: 数据格式验证

## 目标
确保请求和响应的数据格式严格一致。

## 验证内容

### 3.1 请求数据格式

**登录接口示例：**

```typescript
// 前端发送
type LoginRequest = {
  username: string;  // 必填
  password: string;  // 必填
}

// 后端验证 (Zod Schema)
const loginSchema = z.object({
  username: z.string().min(1, '请输入用户名'),
  password: z.string().min(1, '请输入密码'),
});
```

**创建设备接口：**

```typescript
// 前端发送
type CreateDeviceRequest = {
  deviceId: string;    // 设备ID，如 TH001
  name: string;        // 设备名称
  location?: string;   // 位置（可选）
}

// 后端验证
const createDeviceSchema = z.object({
  deviceId: z.string().regex(/^TH\d{3}$/),
  name: z.string().min(1).max(100),
  location: z.string().optional(),
});
```

### 3.2 响应数据格式

**统一响应结构：**

```typescript
// 成功响应
type ApiSuccess<T> = {
  code: 200;
  message: string;
  data: T;
  timestamp: number;
}

// 错误响应
type ApiError = {
  code: number;      // 400 | 401 | 403 | 404 | 500
  message: string;
  data: null;
  timestamp: number;
}
```

### 3.3 数据类型对照表

| 字段 | 前端类型 | 后端类型 | 数据库类型 |
|------|---------|---------|-----------|
| id | number | Int | INT |
| deviceId | string | String | VARCHAR(32) |
| temperature | number | Float | DECIMAL(5,2) |
| status | DeviceStatus | DeviceStatus | ENUM |
| createdAt | string (ISO) | DateTime | DATETIME |
| enabled | boolean | Boolean | BOOLEAN |

### 3.4 日期格式检查

确保前后端日期格式一致：
- 传输格式: ISO 8601 (`2026-03-01T12:00:00Z`)
- 显示格式: 本地化字符串

## 输出

- [ ] 数据类型对照表
- [ ] 字段验证规则清单

## 下一步

进入 [步骤 4: 功能联调测试](step-04-functional-test.md)
