# 后端测试指南

## 测试结构

```
tests/
├── unit/                    # 单元测试
│   ├── config/             # 配置测试
│   ├── db/                 # 数据库测试
│   ├── middleware/         # 中间件测试
│   ├── mqtt/               # MQTT 测试
│   ├── types/              # 类型验证测试
│   ├── utils/              # 工具函数测试
│   └── validations/        # 验证规则测试
├── api/                     # API 路由测试
│   ├── devices.test.js
│   ├── health.test.js
│   └── telemetry.test.js
├── integration/             # 集成测试
│   └── api.workflow.test.js
└── README.md               # 本文件
```

## 运行测试

### 单元测试
```bash
npm run test:unit
```

### API 测试
```bash
npm run test:api
```

### 集成测试
```bash
npm run test:integration
```

### 所有 Jest 测试
```bash
npm run test
```

### 覆盖率报告
```bash
npm run test:coverage
```

### 监视模式
```bash
npm run test:watch
```

## Newman API 自动化测试

### 本地环境
```bash
npm run test:newman
```

### CI/CD 环境
```bash
npm run test:newman:ci
```

### 直接运行 (需要全局安装 newman)
```bash
npx newman run postman/iot-home-api-collection.json \
  -e postman/environment.local.json \
  --reporters cli,htmlextra
```

## 测试覆盖范围

### 单元测试覆盖
- ✅ `utils/errors.js` - 错误类
- ✅ `utils/response.js` - 响应格式化
- ✅ `utils/logger.js` - 日志记录器
- ✅ `middleware/errorHandler.js` - 错误处理中间件
- ✅ `validations/device.js` - 设备验证规则
- ✅ `config/index.js` - 配置管理
- ✅ `db/prisma.js` - Prisma 客户端
- ✅ `types/telemetry.js` - 遥测数据类型
- ✅ `mqtt/rule-engine.js` - 告警规则引擎

### API 测试覆盖
- ✅ `GET /api/v1/health` - 系统健康检查
- ✅ `GET /api/v1/health/mqtt` - MQTT 健康检查
- ✅ `POST /api/v1/devices` - 创建设备
- ✅ `GET /api/v1/devices` - 获取设备列表
- ✅ `GET /api/v1/devices/:id` - 获取设备详情
- ✅ `PUT /api/v1/devices/:id` - 更新设备
- ✅ `DELETE /api/v1/devices/:id` - 删除设备
- ✅ `GET /api/v1/devices/:id/config` - 获取配置
- ✅ `POST /api/v1/devices/:id/config` - 更新配置
- ✅ `POST /api/v1/telemetry` - 上传遥测数据
- ✅ `GET /api/v1/devices/:id/temperatures` - 获取最新温度
- ✅ `GET /api/v1/devices/:id/history` - 获取历史数据
- ✅ `GET /api/v1/devices/:id/stats` - 获取统计数据

### Newman 集成测试覆盖
- ✅ 健康检查端点
- ✅ 设备 CRUD 完整流程
- ✅ 配置管理
- ✅ 温度数据上传和查询
- ✅ 错误场景 (404, 400, 409)
- ✅ 响应时间验证
- ✅ 响应格式验证

## 环境变量

测试使用以下环境变量:

```bash
# 数据库
DATABASE_URL=mysql://user:pass@localhost:3306/iot_home_test

# InfluxDB
INFLUX_URL=http://localhost:8086
INFLUX_TOKEN=your-token
INFLUX_ORG=iot-home
INFLUX_BUCKET=test_bucket

# MQTT
MQTT_BROKER_URL=mqtt://localhost:1883

# API 测试
API_BASE_URL=http://localhost:3000
```

## 添加新测试

### 单元测试示例
```javascript
import { functionToTest } from '@/lib/module';

describe('Module', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should do something', () => {
    const result = functionToTest();
    expect(result).toBe(expected);
  });
});
```

### API 测试示例
```javascript
import { GET } from '@/app/api/v1/route/route';

describe('API Route', () => {
  it('should return data', async () => {
    const request = new Request('http://localhost/api/v1/route');
    const response = await GET(request);
    const data = await response.json();
    
    expect(data.code).toBe(200);
  });
});
```

## 持续集成

在 CI/CD 管道中运行所有测试:

```bash
# 安装依赖
npm ci

# 运行数据库迁移
npm run db:migrate

# 运行所有测试
npm run test:all
```

## 测试报告

Newman 测试报告生成在 `reports/` 目录:
- `newman-report.html` - HTML 格式报告
- `newman-report.json` - JSON 格式报告

Jest 覆盖率报告生成在 `coverage/` 目录。
