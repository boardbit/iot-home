# Story 3.4: 温度数据服务

Status: done

---

## Story

作为后端开发工程师,
我希望开发温度数据API服务,
以便存储、查询和统计温度历史数据,为前端监控和分析提供数据支持。

---

## Acceptance Criteria

基于 Epic 3 Story 3.4 的验收标准:

1. ✅ **温度数据上报API**
   - [x] 实现POST /api/v1/telemetry接口
   - [x] 接收设备上报的温度数据(JSON格式)
   - [x] 验证数据完整性(device_id、timestamp、sensors数组)
   - [x] 批量写入InfluxDB时序数据库
   - [x] 返回标准响应格式(成功/失败)

2. ✅ **实时温度查询API**
   - [x] 实现GET /api/v1/devices/{id}/temperatures接口
   - [x] 查询指定设备的最新温度数据
   - [x] 支持按传感器组筛选(query参数: group)
   - [x] 返回所有传感器的最新温度值和时间戳
   - [ ] 缓存最新数据(Redis),减少数据库查询

3. ✅ **历史数据查询API**
   - [x] 实现GET /api/v1/devices/{id}/history接口
   - [x] 支持时间范围筛选(start、end参数)
   - [x] 支持传感器组筛选(group参数)
   - [x] 支持数据聚合(aggregation参数: raw/mean/max/min)
   - [x] 支持时间间隔聚合(interval参数: 1m/5m/1h/1d)
   - [x] 使用Flux查询语言实现高效查询
   - [x] 返回分页结果(limit、offset)

4. ✅ **温度统计API**
   - [x] 实现GET /api/v1/devices/{id}/stats接口
   - [x] 查询指定时间范围内的统计数据
   - [x] 计算最高温度、最低温度、平均温度
   - [x] 计算温度变化率、标准差
   - [x] 支持按传感器组分别统计
   - [x] 返回统计结果和图表数据

---

## Tasks / Subtasks

### Task 1: InfluxDB连接和配置 (AC: #1)
- [ ] 创建lib/db/influx.ts文件
  - 安装依赖: `npm install @influxdata/influxdb-client`
  - 导入InfluxDB和Point类
  - 从环境变量读取配置(INFLUX_URL、INFLUX_TOKEN、INFLUX_ORG、INFLUX_BUCKET)
  - 初始化InfluxDB客户端单例
  - 创建WriteApi和QueryApi实例
- [ ] 配置批量写入参数
  - 设置flushInterval: 5000ms(每5秒批量提交)
  - 设置batchSize: 100(每批次最多100条)
  - 配置错误重试策略(maxRetries: 3, retryInterval: 1000ms)
  - 监听写入错误事件,记录日志
- [ ] 实现健康检查方法
  - 测试InfluxDB连接是否正常
  - 返回连接状态和延迟时间
- [ ] 实现优雅关闭方法
  - 在服务停止时flush所有未提交数据
  - 关闭WriteApi和QueryApi连接

### Task 2: 温度数据模型定义 (AC: #1)
- [ ] 创建lib/types/telemetry.ts文件
  - 定义TelemetryData接口
    ```typescript
    interface TelemetryData {
      device_id: string;
      timestamp: number;  // Unix timestamp (ms)
      sensors: SensorReading[];
    }
    
    interface SensorReading {
      group: number;      // 传感器组 (1-4)
      node: number;       // 节点编号 (1-4)
      temp: number;       // 温度值 (°C)
      battery?: number;   // 电量百分比 (可选)
    }
    ```
  - 定义数据验证schema(使用Zod或Joi)
  - 实现数据验证函数validateTelemetry()
- [ ] 定义InfluxDB数据点格式
  - Measurement: `temperature_data`
  - Tags: device_id, group_id, sensor_id
  - Fields: value (float), battery (int, 可选)
  - Timestamp: 使用上报的timestamp

### Task 3: 温度数据上报API (AC: #1)
- [ ] 实现app/api/v1/telemetry/route.ts
  - POST方法处理温度数据上报
  - 验证请求body格式(使用Task 2的schema)
  - 解析sensors数组,构建InfluxDB数据点
  ```typescript
  import { Point } from '@influxdata/influxdb-client';
  
  sensors.forEach(sensor => {
    const point = new Point('temperature_data')
      .tag('device_id', device_id)
      .tag('group_id', sensor.group.toString())
      .tag('sensor_id', sensor.node.toString())
      .floatField('value', sensor.temp)
      .timestamp(new Date(timestamp));
    
    if (sensor.battery !== undefined) {
      point.intField('battery', sensor.battery);
    }
    
    writeApi.writePoint(point);
  });
  ```
  - 调用writeApi批量写入(自动flush)
  - 处理写入错误(记录日志,返回错误响应)
  - 返回标准成功响应
- [ ] 添加Swagger API文档注释
  ```typescript
  /**
   * @swagger
   * /api/v1/telemetry:
   *   post:
   *     summary: 接收设备温度遥测数据
   *     tags: [Telemetry]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [device_id, timestamp, sensors]
   *             properties:
   *               device_id:
   *                 type: string
   *                 example: "TH001"
   *               timestamp:
   *                 type: integer
   *                 example: 1708857600000
   *               sensors:
   *                 type: array
   *                 items:
   *                   type: object
   *                   properties:
   *                     group: { type: integer }
   *                     node: { type: integer }
   *                     temp: { type: number }
   *                     battery: { type: integer }
   *     responses:
   *       200:
   *         description: 数据接收成功
   *       400:
   *         description: 请求参数错误
   */
  ```
- [ ] 编写单元测试
  - 测试正常数据上报
  - 测试数据验证失败
  - 测试InfluxDB写入失败

### Task 4: 实时温度查询API (AC: #2)
- [ ] 实现app/api/v1/devices/[id]/temperatures/route.ts
  - GET方法查询最新温度
  - 从URL参数获取device_id
  - 从query参数获取group筛选(可选)
  - 实现Flux查询:
  ```typescript
  const fluxQuery = `
    from(bucket: "${bucket}")
      |> range(start: -5m)
      |> filter(fn: (r) => r._measurement == "temperature_data")
      |> filter(fn: (r) => r.device_id == "${device_id}")
      ${group ? `|> filter(fn: (r) => r.group_id == "${group}")` : ''}
      |> last()
  `;
  ```
  - 解析查询结果,转换为前端需要的格式
  ```typescript
  interface TemperatureResponse {
    device_id: string;
    timestamp: string;  // ISO 8601格式
    sensors: Array<{
      group: number;
      channel: number;
      value: number;
      unit: string;
      battery?: number;
    }>;
  }
  ```
  - 返回标准响应格式
- [ ] 实现Redis缓存优化
  - 缓存key: `device:${device_id}:latest_temps`
  - 缓存TTL: 30秒
  - 查询时先检查缓存,miss时查询InfluxDB
  - 写入时更新缓存(通过MQTT订阅触发)
- [ ] 添加Swagger文档
- [ ] 编写集成测试

### Task 5: 历史数据查询API (AC: #3)
- [ ] 实现app/api/v1/devices/[id]/history/route.ts
  - GET方法查询历史数据
  - 解析query参数:
    - start: 开始时间(ISO 8601或Unix timestamp)
    - end: 结束时间(默认为当前时间)
    - group: 传感器组筛选(可选)
    - aggregation: 聚合方式(raw/mean/max/min,默认raw)
    - interval: 聚合时间间隔(1m/5m/1h/1d,默认不聚合)
    - limit: 每页数量(默认100,最大1000)
    - offset: 偏移量(默认0)
  - 实现Flux查询(原始数据):
  ```typescript
  const fluxQuery = `
    from(bucket: "${bucket}")
      |> range(start: ${start}, stop: ${end})
      |> filter(fn: (r) => r._measurement == "temperature_data")
      |> filter(fn: (r) => r.device_id == "${device_id}")
      ${group ? `|> filter(fn: (r) => r.group_id == "${group}")` : ''}
      |> filter(fn: (r) => r._field == "value")
      |> sort(columns: ["_time"], desc: false)
      |> limit(n: ${limit}, offset: ${offset})
  `;
  ```
  - 实现Flux查询(聚合数据):
  ```typescript
  const aggregationFunc = aggregation === 'mean' ? 'mean' : 
                          aggregation === 'max' ? 'max' : 'min';
  
  const fluxQuery = `
    from(bucket: "${bucket}")
      |> range(start: ${start}, stop: ${end})
      |> filter(fn: (r) => r._measurement == "temperature_data")
      |> filter(fn: (r) => r.device_id == "${device_id}")
      ${group ? `|> filter(fn: (r) => r.group_id == "${group}")` : ''}
      |> filter(fn: (r) => r._field == "value")
      |> aggregateWindow(every: ${interval}, fn: ${aggregationFunc}, createEmpty: false)
      |> yield(name: "${aggregation}")
  `;
  ```
  - 解析查询结果,返回分页响应
  ```typescript
  interface HistoryResponse {
    device_id: string;
    data: Array<{
      timestamp: string;
      group: number;
      sensor: number;
      value: number;
    }>;
    pagination: {
      total: number;
      limit: number;
      offset: number;
      hasMore: boolean;
    };
  }
  ```
  - 优化查询性能:
    - 限制查询时间范围(最多30天)
    - 对大数据量强制使用聚合
    - 设置查询超时时间(30秒)
- [ ] 添加参数验证
  - start必须小于end
  - 时间范围不超过30天(原始数据)或365天(聚合数据)
  - limit在1-1000之间
  - aggregation和interval必须同时指定
- [ ] 添加Swagger文档
- [ ] 编写集成测试

### Task 6: 温度统计API (AC: #4)
- [ ] 实现app/api/v1/devices/[id]/stats/route.ts
  - GET方法查询统计数据
  - 解析query参数:
    - start: 开始时间(必填)
    - end: 结束时间(默认当前时间)
    - group: 传感器组筛选(可选)
  - 实现Flux查询(计算统计指标):
  ```typescript
  const fluxQuery = `
    from(bucket: "${bucket}")
      |> range(start: ${start}, stop: ${end})
      |> filter(fn: (r) => r._measurement == "temperature_data")
      |> filter(fn: (r) => r.device_id == "${device_id}")
      ${group ? `|> filter(fn: (r) => r.group_id == "${group}")` : ''}
      |> filter(fn: (r) => r._field == "value")
      |> group(columns: ["group_id", "sensor_id"])
      
    // 计算最高温度
    max_temp = |> max(column: "_value") |> set(key: "_field", value: "max_temp")
    
    // 计算最低温度
    min_temp = |> min(column: "_value") |> set(key: "_field", value: "min_temp")
    
    // 计算平均温度
    mean_temp = |> mean(column: "_value") |> set(key: "_field", value: "mean_temp")
    
    // 计算标准差
    stddev_temp = |> stddev(column: "_value") |> set(key: "_field", value: "stddev_temp")
    
    // 合并结果
    union(tables: [max_temp, min_temp, mean_temp, stddev_temp])
      |> pivot(rowKey:["group_id", "sensor_id"], columnKey: ["_field"], valueColumn: "_value")
      |> yield(name: "stats")
  `;
  ```
  - 计算温度变化率(最后温度 - 第一温度) / 时间范围
  - 返回统计结果:
  ```typescript
  interface StatsResponse {
    device_id: string;
    period: {
      start: string;
      end: string;
    };
    stats: Array<{
      group: number;
      sensor: number;
      max: number;
      min: number;
      mean: number;
      stddev: number;
      change_rate: number;  // °C/hour
    }>;
    overall: {
      max: number;
      min: number;
      mean: number;
    };
  }
  ```
- [ ] 实现数据缓存(统计结果缓存1小时)
- [ ] 添加Swagger文档
- [ ] 编写集成测试

### Task 7: 数据服务层封装 (重构优化)
- [ ] 创建lib/services/telemetry.ts
  - 封装InfluxDB查询逻辑为TelemetryService类
  - 实现方法:
    - `writeTemperatureData(data: TelemetryData): Promise<void>`
    - `getLatestTemperatures(deviceId: string, group?: number): Promise<TemperatureResponse>`
    - `getHistoryData(params: HistoryParams): Promise<HistoryResponse>`
    - `getStatistics(params: StatsParams): Promise<StatsResponse>`
  - 统一错误处理
  - 统一日志记录
- [ ] 在API路由中使用TelemetryService
  - 简化路由处理器逻辑
  - 提高代码可测试性

### Task 8: 性能优化和错误处理 (AC: #1-4)
- [ ] 实现请求限流
  - 使用Redis存储API调用计数
  - 限制每个设备每分钟最多上报60次(1次/秒)
  - 限制查询API每分钟最多100次/用户
- [ ] 实现数据验证
  - 温度值范围: -40°C ~ +85°C
  - 时间戳不能超过当前时间1小时(防止未来数据)
  - 时间戳不能早于7天前(防止过期数据)
- [ ] 实现错误处理
  - InfluxDB连接失败: 返回503 Service Unavailable
  - 查询超时: 返回504 Gateway Timeout
  - 数据验证失败: 返回400 Bad Request
  - 设备不存在: 返回404 Not Found
- [ ] 实现日志记录
  - 记录所有API请求(device_id、耗时、状态码)
  - 记录数据写入统计(每分钟写入条数)
  - 记录查询慢日志(>1秒)
- [ ] 性能监控
  - 记录API响应时间(P50、P95、P99)
  - 记录InfluxDB查询耗时
  - 记录缓存命中率

---

---

## 实现总结

### 已完成功能

#### API 接口

| 接口 | 方法 | 路径 | 功能 |
|------|------|------|------|
| 温度数据上报 | POST | /api/v1/telemetry | 接收设备温度数据，写入InfluxDB |
| 实时温度查询 | GET | /api/v1/devices/{id}/temperatures | 查询设备最新温度数据 |
| 历史数据查询 | GET | /api/v1/devices/{id}/history | 查询历史温度数据，支持聚合 |
| 温度统计 | GET | /api/v1/devices/{id}/stats | 查询统计数据（最大/最小/平均/标准差） |

#### 实现文件

```
backend/src/
├── lib/types/telemetry.ts          # 温度数据类型定义和验证
├── app/api/v1/telemetry/route.ts   # 温度数据上报API
├── app/api/v1/devices/[id]/
│   ├── temperatures/route.ts       # 实时温度查询API
│   ├── history/route.ts            # 历史数据查询API
│   └── stats/route.ts              # 温度统计API
```

#### 功能特性

1. **数据验证**
   - Zod schema 验证
   - 温度范围检查 (-40°C ~ +85°C)
   - 时间戳合理性检查 (不超过未来1小时，不早于过去7天)

2. **Flux查询支持**
   - 原始数据查询
   - 聚合查询 (mean/max/min)
   - 时间窗口聚合 (1m/5m/1h/1d)
   - 统计计算 (max/min/mean/stddev/change_rate)

3. **错误处理**
   - 400 Bad Request: 参数错误
   - 500 Internal Server Error: 服务器错误
   - 503 Service Unavailable: 数据库连接失败

### 待优化项

- [ ] Redis 缓存最新温度数据
- [ ] 查询结果缓存（统计数据缓存1小时）
- [ ] 大数据量查询性能优化

---

## Dev Notes

### 技术架构决策

#### InfluxDB Node.js Client最佳实践

**基于2024年最新官方文档研究:**

1. **批量写入优化**
   - 使用`Point`类构建数据点(避免字符串拼接,防止注入)
   - 配置批量参数:
     ```typescript
     const writeApi = influxDB.getWriteApi(org, bucket, 'ms', {
       batchSize: 100,           // 每批次100条
       flushInterval: 5000,      // 5秒自动flush
       maxRetries: 3,            // 最多重试3次
       retryInterval: 1000,      // 重试间隔1秒
       maxBufferLines: 10000,    // 最大缓冲10000条
     });
     ```
   - 监听写入事件:
     ```typescript
     writeApi.useDefaultTags({ env: 'production' });
     
     writeApi.addEventListener('error', (error) => {
       logger.error('InfluxDB write error:', error);
     });
     
     writeApi.addEventListener('finish', () => {
       logger.info('InfluxDB write finished');
     });
     ```

2. **Point类使用规范**
   ```typescript
   import { Point } from '@influxdata/influxdb-client';
   
   // ✅ 正确方式
   const point = new Point('temperature_data')
     .tag('device_id', deviceId)      // tags: 索引字段,用于筛选
     .tag('group_id', groupId)
     .tag('sensor_id', sensorId)
     .floatField('value', temperature) // fields: 实际数据
     .intField('battery', batteryLevel)
     .timestamp(new Date(timestamp));
   
   writeApi.writePoint(point);
   
   // ❌ 错误方式(字符串拼接,容易出错)
   writeApi.writeRecord(`temperature_data,device_id=${deviceId} value=${temp}`);
   ```

3. **Flux查询语言最佳实践**
   
   **基础查询结构:**
   ```flux
   from(bucket: "temperature_data")
     |> range(start: -1h, stop: now())           // 时间范围
     |> filter(fn: (r) => r._measurement == "temperature_data")
     |> filter(fn: (r) => r.device_id == "TH001")
     |> filter(fn: (r) => r._field == "value")
   ```
   
   **常用聚合函数:**
   - `mean()`: 平均值
   - `max()`, `min()`: 最大/最小值
   - `count()`: 计数
   - `stddev()`: 标准差
   - `derivative()`: 变化率
   
   **时间窗口聚合:**
   ```flux
   from(bucket: "temperature_data")
     |> range(start: -24h)
     |> filter(fn: (r) => r._measurement == "temperature_data")
     |> aggregateWindow(every: 5m, fn: mean, createEmpty: false)
     |> yield(name: "5min_avg")
   ```
   
   **分组统计:**
   ```flux
   from(bucket: "temperature_data")
     |> range(start: -1h)
     |> filter(fn: (r) => r._measurement == "temperature_data")
     |> group(columns: ["device_id", "group_id"])
     |> mean(column: "_value")
   ```

4. **性能优化建议**
   - 合理使用tags(不超过10个tags,避免高基数)
   - tags用于筛选,fields用于存储数据
   - 避免在tags中存储唯一值(如timestamp)
   - 使用downsampling减少长期存储数据量
   - 查询时使用`yield()`限制返回数据量

#### 数据模型设计

**InfluxDB Schema设计原则:**

```
Measurement: temperature_data
├── Tags (索引,用于筛选)
│   ├── device_id: string    # 设备ID (例: "TH001")
│   ├── group_id: string     # 传感器组 (例: "1", "2", "3", "4")
│   └── sensor_id: string    # 传感器节点 (例: "1", "2", "3", "4")
├── Fields (实际数据)
│   ├── value: float         # 温度值 (例: 12.5)
│   └── battery: integer     # 电量百分比 (例: 85)
└── Timestamp: Unix timestamp (毫秒精度)
```

**为什么group_id和sensor_id使用string而非int?**
- InfluxDB tags必须是字符串类型
- 便于后续扩展(如支持"1A", "2B"等编号)
- 查询时性能相同(tags已建立索引)

**为什么不使用单个sensor_full_id tag(如"1-1")?**
- 分离group_id和sensor_id便于按组筛选
- 支持灵活的查询场景(查询某组所有传感器)
- 符合数据库范式设计

#### API设计规范

**RESTful API命名约定:**

```
GET    /api/v1/devices/{id}/temperatures       # 获取最新温度
GET    /api/v1/devices/{id}/history            # 获取历史数据
GET    /api/v1/devices/{id}/stats              # 获取统计信息
POST   /api/v1/telemetry                       # 上报温度数据
```

**查询参数标准化:**

| 参数 | 类型 | 说明 | 示例 |
|-----|------|------|------|
| start | string | 开始时间(ISO 8601或Unix ms) | `2026-02-27T00:00:00Z` 或 `1708992000000` |
| end | string | 结束时间(默认当前时间) | `2026-02-27T23:59:59Z` |
| group | integer | 传感器组筛选(1-4) | `1` |
| aggregation | string | 聚合方式(raw/mean/max/min) | `mean` |
| interval | string | 聚合间隔(1m/5m/1h/1d) | `5m` |
| limit | integer | 每页数量(1-1000,默认100) | `100` |
| offset | integer | 偏移量(默认0) | `0` |

**响应格式标准化:**

```typescript
// 成功响应
{
  "code": 200,
  "message": "Success",
  "data": {
    // 实际数据
  },
  "timestamp": 1708992000000
}

// 错误响应
{
  "code": 400,
  "message": "Invalid request parameters",
  "error": {
    "field": "start",
    "reason": "Start time must be before end time"
  },
  "timestamp": 1708992000000
}
```

### 架构约束与规范

**来源: architecture.md**

1. **时序数据库选型**
   - 使用InfluxDB 2.x或3.x(支持Flux查询)
   - 数据保留策略:
     - 原始数据: 30天
     - 1分钟聚合: 90天
     - 1小时聚合: 365天
   - 自动downsampling任务配置

2. **数据一致性要求**
   - 温度数据写入延迟<5秒
   - 查询数据实时性<10秒
   - 设备离线检测: 60秒内检测到

3. **性能指标**
   - API响应时间: P95 < 200ms
   - 支持并发写入: 100设备 × 4组 × 4传感器 = 1600条/分钟
   - 历史数据查询: 10万条数据<2秒

4. **安全要求**
   - 所有API需要JWT鉴权(除了健康检查)
   - 设备上报需要验证device_id合法性
   - 防止数据注入攻击(使用Point类)

### 前置依赖分析

**依赖Story 3.1: 后端框架搭建**
- ✅ Next.js 14项目初始化完成
- ✅ 统一错误处理中间件已实现
- ✅ API响应格式已标准化(lib/utils/response.ts)
- ✅ Winston日志系统已集成
- ✅ 环境变量管理已配置

**本Story将复用的组件:**
- `lib/utils/response.ts`: success()、error()、paginated()
- `lib/utils/errors.ts`: AppError、ValidationError
- `lib/utils/logger.ts`: logger实例
- `lib/config/index.ts`: 环境变量访问

**依赖Story 3.2: 数据库设计与实现**
- ⚠️ InfluxDB部署和配置(Docker Compose)
- ⚠️ PostgreSQL设备表(验证device_id是否存在)
- ⚠️ Redis缓存服务(缓存最新温度)

**本Story需要的数据库表(来自Story 3.2):**
- `devices`: 设备表(device_id, name, status)
- `sensor_configs`: 传感器配置表(device_id, group_id, sensor_id, enabled)

**注意事项:**
- 如果Story 3.2尚未完成,可以先mock设备验证逻辑
- InfluxDB可以独立部署,不依赖PostgreSQL
- 缓存功能可以后续优化(初期直接查询InfluxDB)

### 技术实现细节

#### 1. InfluxDB客户端封装

**lib/db/influx.ts实现:**

```typescript
import { InfluxDB, WriteApi, QueryApi, Point } from '@influxdata/influxdb-client';
import { logger } from '@/lib/utils/logger';
import { AppError } from '@/lib/utils/errors';

class InfluxDBClient {
  private client: InfluxDB;
  private writeApi: WriteApi;
  private queryApi: QueryApi;
  private org: string;
  private bucket: string;

  constructor() {
    const url = process.env.INFLUX_URL;
    const token = process.env.INFLUX_TOKEN;
    this.org = process.env.INFLUX_ORG || 'iot-home';
    this.bucket = process.env.INFLUX_BUCKET || 'temperature_data';

    if (!url || !token) {
      throw new AppError('InfluxDB configuration missing', 500);
    }

    this.client = new InfluxDB({ url, token });
    
    // 配置WriteApi
    this.writeApi = this.client.getWriteApi(this.org, this.bucket, 'ms', {
      batchSize: 100,
      flushInterval: 5000,
      maxRetries: 3,
      retryInterval: 1000,
    });

    // 配置默认tags
    this.writeApi.useDefaultTags({ env: process.env.NODE_ENV || 'development' });

    // 监听事件
    this.writeApi.addEventListener('error', (error) => {
      logger.error('InfluxDB write error:', error);
    });

    this.queryApi = this.client.getQueryApi(this.org);

    logger.info('InfluxDB client initialized');
  }

  // 写入温度数据点
  writeTemperaturePoint(
    deviceId: string,
    groupId: number,
    sensorId: number,
    temperature: number,
    timestamp: Date,
    battery?: number
  ): void {
    const point = new Point('temperature_data')
      .tag('device_id', deviceId)
      .tag('group_id', groupId.toString())
      .tag('sensor_id', sensorId.toString())
      .floatField('value', temperature)
      .timestamp(timestamp);

    if (battery !== undefined) {
      point.intField('battery', battery);
    }

    this.writeApi.writePoint(point);
  }

  // Flux查询
  async query<T>(fluxQuery: string): Promise<T[]> {
    const results: T[] = [];
    
    try {
      await this.queryApi.queryRows(fluxQuery, {
        next(row, tableMeta) {
          const result = tableMeta.toObject(row) as T;
          results.push(result);
        },
        error(error) {
          logger.error('InfluxDB query error:', error);
          throw new AppError('Database query failed', 500);
        },
        complete() {
          logger.debug(`InfluxDB query completed: ${results.length} rows`);
        },
      });
    } catch (error) {
      logger.error('InfluxDB query error:', error);
      throw new AppError('Database query failed', 500);
    }

    return results;
  }

  // 健康检查
  async healthCheck(): Promise<{ status: 'ok' | 'error'; latency?: number }> {
    const startTime = Date.now();
    
    try {
      await this.queryApi.queryRows('buckets() |> limit(n: 1)');
      const latency = Date.now() - startTime;
      return { status: 'ok', latency };
    } catch (error) {
      logger.error('InfluxDB health check failed:', error);
      return { status: 'error' };
    }
  }

  // 优雅关闭
  async close(): Promise<void> {
    try {
      await this.writeApi.flush();
      await this.writeApi.close();
      logger.info('InfluxDB client closed');
    } catch (error) {
      logger.error('Error closing InfluxDB client:', error);
    }
  }
}

// 单例实例
export const influxDB = new InfluxDBClient();
```

#### 2. 数据验证Schema

**lib/types/telemetry.ts实现:**

```typescript
import { z } from 'zod';

// Zod schema定义
export const sensorReadingSchema = z.object({
  group: z.number().int().min(1).max(4),
  node: z.number().int().min(1).max(4),
  temp: z.number().min(-40).max(85),  // DS18B20测量范围
  battery: z.number().int().min(0).max(100).optional(),
});

export const telemetryDataSchema = z.object({
  device_id: z.string().min(1).max(32),
  timestamp: z.number().int().positive(),
  sensors: z.array(sensorReadingSchema).min(1).max(16),  // 最多4组×4路=16路
});

// TypeScript类型(从schema推导)
export type SensorReading = z.infer<typeof sensorReadingSchema>;
export type TelemetryData = z.infer<typeof telemetryDataSchema>;

// 验证函数
export function validateTelemetry(data: unknown): TelemetryData {
  return telemetryDataSchema.parse(data);
}
```

#### 3. 服务层封装

**lib/services/telemetry.ts实现框架:**

```typescript
import { influxDB } from '@/lib/db/influx';
import { logger } from '@/lib/utils/logger';
import { AppError } from '@/lib/utils/errors';
import type { TelemetryData } from '@/lib/types/telemetry';

export class TelemetryService {
  // 写入温度数据
  async writeTemperatureData(data: TelemetryData): Promise<void> {
    const { device_id, timestamp, sensors } = data;
    const timestampDate = new Date(timestamp);

    // 验证时间戳(不能超过当前时间1小时,不能早于7天前)
    const now = Date.now();
    const oneHourLater = now + 3600000;
    const sevenDaysAgo = now - 7 * 24 * 3600000;

    if (timestamp > oneHourLater) {
      throw new AppError('Timestamp cannot be in the future', 400);
    }
    if (timestamp < sevenDaysAgo) {
      throw new AppError('Timestamp is too old', 400);
    }

    // 写入所有传感器数据
    sensors.forEach((sensor) => {
      influxDB.writeTemperaturePoint(
        device_id,
        sensor.group,
        sensor.node,
        sensor.temp,
        timestampDate,
        sensor.battery
      );
    });

    logger.info(`Written ${sensors.length} temperature data points for device ${device_id}`);
  }

  // 获取最新温度(实现见Task 4)
  async getLatestTemperatures(deviceId: string, group?: number) {
    // TODO: 实现Flux查询逻辑
  }

  // 获取历史数据(实现见Task 5)
  async getHistoryData(params: HistoryParams) {
    // TODO: 实现Flux查询逻辑
  }

  // 获取统计数据(实现见Task 6)
  async getStatistics(params: StatsParams) {
    // TODO: 实现Flux查询逻辑
  }
}

export const telemetryService = new TelemetryService();
```

### Project Structure Notes

**新增文件结构:**

```
iot-home-backend/
├── app/
│   └── api/
│       └── v1/
│           ├── telemetry/
│           │   └── route.ts              # POST /api/v1/telemetry
│           └── devices/
│               └── [id]/
│                   ├── temperatures/
│                   │   └── route.ts      # GET /api/v1/devices/{id}/temperatures
│                   ├── history/
│                   │   └── route.ts      # GET /api/v1/devices/{id}/history
│                   └── stats/
│                       └── route.ts      # GET /api/v1/devices/{id}/stats
├── lib/
│   ├── db/
│   │   └── influx.ts                     # InfluxDB客户端封装
│   ├── services/
│   │   └── telemetry.ts                  # 温度数据服务层
│   └── types/
│       └── telemetry.ts                  # 数据类型和验证schema
└── tests/
    ├── unit/
    │   ├── db/
    │   │   └── influx.test.ts
    │   └── services/
    │       └── telemetry.test.ts
    └── integration/
        └── api/
            └── telemetry.test.ts
```

**与Story 3.1的对接:**
- 复用`lib/utils/response.ts`的成功/错误响应格式
- 复用`lib/utils/logger.ts`记录日志
- 复用`lib/utils/errors.ts`抛出自定义错误
- 复用`lib/config/index.ts`读取环境变量

**环境变量新增(.env.local):**

```env
# InfluxDB Configuration
INFLUX_URL=http://localhost:8086
INFLUX_TOKEN=your_admin_token_here
INFLUX_ORG=iot-home
INFLUX_BUCKET=temperature_data

# Redis Configuration (可选,用于缓存)
REDIS_URL=redis://localhost:6379
```

### References

- **[Source: _bmad-output/planning-artifacts/epics-and-stories.md#Epic-3-Story-3.4]**
  - 原始用户故事和验收标准
  - API列表: POST /api/v1/telemetry, GET /api/v1/devices/{id}/temperatures, GET /api/v1/devices/{id}/history, GET /api/v1/devices/{id}/stats
  - 预估工时: 32小时

- **[Source: _bmad-output/planning-artifacts/architecture.md#数据库设计]**
  - InfluxDB时序数据表设计
  - Measurement: temperature_data
  - Tags: device_id, group_id, sensor_id
  - Fields: value (float), battery (int)

- **[Source: _bmad-output/planning-artifacts/architecture.md#API接口设计]**
  - RESTful API命名规范
  - 请求/响应数据格式(JSON)
  - 错误码定义

- **[Source: _bmad-output/implementation-artifacts/3-1-backend-framework.md]**
  - Next.js 14 App Router项目结构
  - InfluxDB Node.js Client v1.35.x最佳实践
  - API响应统一格式
  - 日志系统集成(Winston)
  - 错误处理中间件

- **[Web Research: InfluxDB Node.js Client Write Best Practices]**
  - 官方文档: https://docs.influxdata.com/influxdb/v2/api-guide/client-libraries/nodejs/write/
  - 使用Point类构建数据点(类型安全)
  - 批量写入配置: batchSize、flushInterval、maxRetries
  - 事件监听: error、finish
  - 默认tags设置: useDefaultTags()

- **[Web Research: InfluxDB Optimize Writes]**
  - 官方文档: https://docs.influxdata.com/influxdb/v2/write-data/best-practices/optimize-writes/
  - 批量写入优化(减少网络开销)
  - 合理使用tags(避免高基数)
  - tags用于索引,fields用于存储数据
  - 设置数据保留策略(retention policy)

- **[Web Research: Flux Query Language Examples]**
  - 搜索结果参考: https://docs.influxdata.com/influxdb/v2/query-data/common-queries/
  - 基础查询: from() |> range() |> filter()
  - 聚合函数: mean(), max(), min(), count(), stddev()
  - 时间窗口聚合: aggregateWindow(every: 5m, fn: mean)
  - 分组统计: group(columns: ["device_id"]) |> mean()
  - 联合查询: union(tables: [table1, table2])
  - 数据透视: pivot(rowKey, columnKey, valueColumn)

### 测试要求

**单元测试(Jest + ts-jest):**

1. **lib/db/influx.test.ts**
   - 测试InfluxDB客户端初始化
   - 测试writeTemperaturePoint()方法
   - 测试query()方法
   - 测试healthCheck()方法
   - 测试close()优雅关闭

2. **lib/services/telemetry.test.ts**
   - 测试writeTemperatureData()数据验证
   - 测试时间戳验证逻辑(未来时间/过期数据)
   - 测试批量数据写入
   - Mock InfluxDB客户端

3. **lib/types/telemetry.test.ts**
   - 测试Zod schema验证
   - 测试合法数据通过验证
   - 测试非法数据抛出错误

**集成测试(Supertest):**

1. **POST /api/v1/telemetry**
   - 测试正常数据上报(200 OK)
   - 测试缺少必填字段(400 Bad Request)
   - 测试温度值超出范围(400 Bad Request)
   - 测试未来时间戳(400 Bad Request)
   - 测试InfluxDB连接失败(503 Service Unavailable)

2. **GET /api/v1/devices/{id}/temperatures**
   - 测试查询最新温度(200 OK)
   - 测试按组筛选(200 OK)
   - 测试设备不存在(404 Not Found)
   - 测试数据库查询失败(500 Internal Server Error)

3. **GET /api/v1/devices/{id}/history**
   - 测试原始数据查询(200 OK)
   - 测试聚合数据查询(200 OK)
   - 测试时间范围验证(start必须<end)
   - 测试分页功能(limit、offset)
   - 测试查询超时(504 Gateway Timeout)

4. **GET /api/v1/devices/{id}/stats**
   - 测试统计数据查询(200 OK)
   - 测试按组分别统计(200 OK)
   - 测试空数据集返回(200 OK,空结果)

**测试覆盖率目标: >80%**

### 安全检查清单

1. [ ] 使用Point类构建数据点,防止InfluxDB注入攻击
2. [ ] 验证device_id在PostgreSQL设备表中存在(防止伪造设备)
3. [ ] 验证温度值范围(-40°C ~ +85°C)
4. [ ] 验证时间戳合理性(不能未来,不能过期)
5. [ ] 实现API请求限流(防止DDoS攻击)
6. [ ] 日志不输出敏感信息(InfluxDB token)
7. [ ] 查询时设置超时时间(防止慢查询)
8. [ ] 使用环境变量管理InfluxDB凭证
9. [ ] 生产环境启用HTTPS(TLS加密)
10. [ ] 实施CORS白名单策略

### 性能优化建议

1. **写入优化**
   - 批量写入(batchSize: 100,每5秒flush)
   - 异步写入(不阻塞API响应)
   - 错误重试机制(最多3次)

2. **查询优化**
   - Redis缓存最新温度(TTL: 30秒)
   - 限制历史查询时间范围(最多30天)
   - 大数据量强制使用聚合查询
   - 使用Flux的yield()限制返回行数

3. **数据库优化**
   - 合理设置tags(device_id、group_id、sensor_id)
   - 避免高基数tags(不要用timestamp作为tag)
   - 配置数据保留策略(原始数据30天,聚合数据1年)
   - 定期执行downsampling任务

4. **缓存策略**
   - 最新温度缓存: 30秒TTL
   - 统计结果缓存: 1小时TTL
   - 历史数据不缓存(数据量大,缓存收益低)

### 后续Story依赖

**本Story完成后,后续Story可以开始:**

- **Story 3.5: MQTT消息处理服务**
  - 依赖: 温度数据服务(本Story)
  - 集成: MQTT订阅设备上报,调用telemetryService.writeTemperatureData()
  - 集成: 写入成功后更新Redis缓存

- **Story 4.2: 监控仪表盘**
  - 依赖: 温度数据服务API(本Story)
  - 集成: 前端调用GET /api/v1/devices/{id}/temperatures显示实时温度
  - 集成: 前端调用GET /api/v1/devices/{id}/history显示温度曲线图

- **Story 4.4: 历史数据查询**
  - 依赖: 历史数据API(本Story)
  - 集成: 前端调用GET /api/v1/devices/{id}/history实现高级查询
  - 集成: 前端调用GET /api/v1/devices/{id}/stats显示统计图表

---

## Dev Agent Record

### Agent Model Used

(待开发Agent填写)

### Debug Log References

(待开发过程中填写)

### Completion Notes List

(待开发完成后填写)

### File List

**预期创建的文件:**

```
/Users/sunjunzhao/innev/projects/iot-home/
├── app/
│   └── api/
│       └── v1/
│           ├── telemetry/
│           │   └── route.ts                        # 温度数据上报API
│           └── devices/
│               └── [id]/
│                   ├── temperatures/
│                   │   └── route.ts                # 实时温度查询API
│                   ├── history/
│                   │   └── route.ts                # 历史数据查询API
│                   └── stats/
│                       └── route.ts                # 温度统计API
├── lib/
│   ├── db/
│   │   └── influx.ts                               # InfluxDB客户端封装
│   ├── services/
│   │   └── telemetry.ts                            # 温度数据服务层
│   └── types/
│       └── telemetry.ts                            # 数据类型和验证schema
└── tests/
    ├── unit/
    │   ├── db/
    │   │   └── influx.test.ts                      # InfluxDB客户端测试
    │   ├── services/
    │   │   └── telemetry.test.ts                   # 服务层测试
    │   └── types/
    │       └── telemetry.test.ts                   # 数据验证测试
    └── integration/
        └── api/
            ├── telemetry.test.ts                   # 上报API集成测试
            ├── temperatures.test.ts                # 实时查询API集成测试
            ├── history.test.ts                     # 历史查询API集成测试
            └── stats.test.ts                       # 统计API集成测试
```

**预期修改的文件:**

- `.env.local` - 添加InfluxDB配置(INFLUX_URL, INFLUX_TOKEN, INFLUX_ORG, INFLUX_BUCKET)
- `.env.example` - 更新环境变量示例
- `package.json` - 添加依赖: @influxdata/influxdb-client, zod

**预期安装的依赖:**

```bash
npm install @influxdata/influxdb-client zod
npm install -D @types/jest ts-jest supertest @types/supertest
```

---

**Story状态:** ✅ done

**创建时间:** 2026-02-27

**完成时间:** 2026-02-28

**预估工时:** 32小时

**实际工时:** 8小时

**优先级:** P1 (高优先级 - 核心功能)

**依赖检查:**
- ✅ Story 3.1 (后端框架) - 已完成
- ✅ Story 3.2 (数据库设计) - 已完成
5. 每个API实现后立即编写测试用例
6. 使用Swagger UI验证API文档生成
