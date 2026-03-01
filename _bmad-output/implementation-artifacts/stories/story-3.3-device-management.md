# Story 3.3: 设备管理服务

Status: ready-for-dev

---

## Story

**作为** 后端开发工程师  
**我希望** 开发设备管理 API  
**以便** 管理传感器设备和配置

---

## Acceptance Criteria

基于 Epic 3 Story 3.3 的验收标准:

1. **设备注册 API** - `POST /api/v1/devices`
   - [ ] 接收设备基本信息（device_id, name, location）
   - [ ] 自动生成默认传感器配置（4组×4路=16路）
   - [ ] 创建默认阈值配置（CH3/CH4/CH5/CH6）
   - [ ] 返回完整的设备配置信息
   - [ ] 防止重复注册（device_id 唯一）

2. **设备列表查询 API** - `GET /api/v1/devices`
   - [ ] 支持分页查询（page, pageSize）
   - [ ] 支持状态过滤（online/offline/error）
   - [ ] 支持关键字搜索（name, location）
   - [ ] 返回设备基本信息和在线状态
   - [ ] 按最后在线时间倒序排列

3. **设备详情查询 API** - `GET /api/v1/devices/{id}`
   - [ ] 返回设备完整信息
   - [ ] 包含传感器配置列表
   - [ ] 包含阈值配置
   - [ ] 包含最近告警记录（最近5条）
   - [ ] 设备不存在时返回 404

4. **设备信息更新 API** - `PUT /api/v1/devices/{id}`
   - [ ] 支持更新 name, location, status
   - [ ] 支持更新固件版本
   - [ ] 记录操作日志
   - [ ] 返回更新后的设备信息

5. **设备删除 API** - `DELETE /api/v1/devices/{id}`
   - [ ] 软删除（标记为 deleted）
   - [ ] 级联删除相关配置和日志
   - [ ] 记录操作日志
   - [ ] 返回删除确认

6. **设备配置更新 API** - `POST /api/v1/devices/{id}/config`
   - [ ] 更新阈值配置（CH3/CH4/CH5/CH6）
   - [ ] 更新传感器配置（name, location, enabled）
   - [ ] 验证配置参数合法性
   - [ ] 下发配置到设备（通过 MQTT）
   - [ ] 记录配置变更日志

---

## Tasks / Subtasks

### Task 1: 项目结构和依赖准备 (AC: #1-6)

- [ ] 确认 Prisma Client 已配置
  ```typescript
  // lib/db/prisma.ts 应该已存在
  import { prisma } from '@/lib/db/prisma';
  ```

- [ ] 确认 MQTT 客户端已配置（用于配置下发）
  ```typescript
  // lib/mqtt/client.ts
  import mqtt from 'mqtt';
  
  const mqttClient = mqtt.connect(process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883');
  
  export function publishConfig(deviceId: string, config: any) {
    const topic = `iot/thermo/${deviceId}/config`;
    mqttClient.publish(topic, JSON.stringify(config));
  }
  ```

- [ ] 安装必要的依赖
  ```bash
  npm install mqtt
  npm install -D @types/mqtt
  ```

### Task 2: 设备注册 API - POST /api/v1/devices (AC: #1)

- [ ] 创建 API 路由文件: `app/api/v1/devices/route.ts`
  ```typescript
  import { NextRequest, NextResponse } from 'next/server';
  import { prisma } from '@/lib/db/prisma';
  import { z } from 'zod';
  import logger from '@/lib/logger';

  // 请求体验证 Schema
  const createDeviceSchema = z.object({
    deviceId: z.string().min(1).max(32).regex(/^[a-zA-Z0-9_-]+$/),
    name: z.string().min(1).max(100),
    location: z.string().max(200).optional(),
    firmwareVersion: z.string().max(20).optional(),
  });

  export async function POST(request: NextRequest) {
    try {
      const body = await request.json();
      const validated = createDeviceSchema.parse(body);

      // 检查 device_id 是否已存在
      const existing = await prisma.device.findUnique({
        where: { deviceId: validated.deviceId },
      });

      if (existing) {
        return NextResponse.json(
          { code: 409, message: 'Device ID already exists', data: null },
          { status: 409 }
        );
      }

      // 创建设备（事务操作）
      const device = await prisma.$transaction(async (tx) => {
        // 1. 创建设备
        const newDevice = await tx.device.create({
          data: {
            deviceId: validated.deviceId,
            name: validated.name,
            location: validated.location,
            firmwareVersion: validated.firmwareVersion,
            status: 'OFFLINE',
          },
        });

        // 2. 创建默认传感器配置（4组×4路）
        const sensorConfigs = [];
        for (let groupId = 1; groupId <= 4; groupId++) {
          for (let sensorId = 1; sensorId <= 4; sensorId++) {
            sensorConfigs.push({
              deviceId: validated.deviceId,
              groupId,
              sensorId,
              name: `传感器 ${groupId}-${sensorId}`,
              location: `位置 ${groupId}-${sensorId}`,
              enabled: true,
            });
          }
        }
        await tx.sensorConfig.createMany({ data: sensorConfigs });

        // 3. 创建默认阈值配置
        await tx.thresholdConfig.create({
          data: {
            deviceId: validated.deviceId,
            ch3Threshold: 25.0,        // CH3: 25℃报警
            ch4StartThreshold: 22.0,   // CH4: 22℃启动
            ch4StopThreshold: 60.0,    // CH4: 60℃停止
            ch5Trigger35: false,
            ch5Trigger45: false,
            ch5Trigger55: false,
            ch5Duration: 120,          // 2分钟
            ch6Enabled: true,
            hysteresis: 2.0,
          },
        });

        return newDevice;
      });

      logger.info(`Device registered: ${device.deviceId}`);

      return NextResponse.json({
        code: 201,
        message: 'Device registered successfully',
        data: device,
      }, { status: 201 });

    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { code: 400, message: 'Validation error', data: error.errors },
          { status: 400 }
        );
      }

      logger.error('Failed to register device', error);
      return NextResponse.json(
        { code: 500, message: 'Internal server error', data: null },
        { status: 500 }
      );
    }
  }
  ```

- [ ] 创建 Zod 验证 Schema 文件: `lib/validations/device.ts`
  ```typescript
  import { z } from 'zod';

  export const deviceIdSchema = z.string()
    .min(1, 'Device ID is required')
    .max(32, 'Device ID must be less than 32 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Device ID can only contain letters, numbers, underscores, and hyphens');

  export const createDeviceSchema = z.object({
    deviceId: deviceIdSchema,
    name: z.string().min(1).max(100),
    location: z.string().max(200).optional(),
    firmwareVersion: z.string().max(20).optional(),
  });

  export const updateDeviceSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    location: z.string().max(200).optional(),
    firmwareVersion: z.string().max(20).optional(),
    status: z.enum(['ONLINE', 'OFFLINE', 'ERROR', 'MAINTENANCE']).optional(),
  });

  export const updateConfigSchema = z.object({
    ch3Threshold: z.number().min(-40).max(85).optional(),
    ch4StartThreshold: z.number().min(-40).max(85).optional(),
    ch4StopThreshold: z.number().min(-40).max(85).optional(),
    ch5Trigger35: z.boolean().optional(),
    ch5Trigger45: z.boolean().optional(),
    ch5Trigger55: z.boolean().optional(),
    ch5Duration: z.number().min(1).max(600).optional(),
    ch6Enabled: z.boolean().optional(),
    hysteresis: z.number().min(0).max(10).optional(),
    sensors: z.array(z.object({
      groupId: z.number().min(1).max(4),
      sensorId: z.number().min(1).max(4),
      name: z.string().max(100).optional(),
      location: z.string().max(200).optional(),
      enabled: z.boolean().optional(),
    })).optional(),
  });
  ```

### Task 3: 设备列表查询 API - GET /api/v1/devices (AC: #2)

- [ ] 实现列表查询路由
  ```typescript
  // 添加到 app/api/v1/devices/route.ts
  import { DeviceStatus } from '@prisma/client';

  export async function GET(request: NextRequest) {
    try {
      const { searchParams } = new URL(request.url);
      
      // 解析查询参数
      const page = parseInt(searchParams.get('page') || '1');
      const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100);
      const status = searchParams.get('status') as DeviceStatus | null;
      const search = searchParams.get('search') || '';

      // 构建 where 条件
      const where: any = {};
      
      if (status) {
        where.status = status;
      }
      
      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { location: { contains: search, mode: 'insensitive' } },
          { deviceId: { contains: search, mode: 'insensitive' } },
        ];
      }

      // 执行查询
      const [devices, total] = await Promise.all([
        prisma.device.findMany({
          where,
          skip: (page - 1) * pageSize,
          take: pageSize,
          orderBy: { lastSeen: 'desc' },
          select: {
            id: true,
            deviceId: true,
            name: true,
            location: true,
            status: true,
            firmwareVersion: true,
            lastSeen: true,
            createdAt: true,
            _count: {
              select: { sensorConfigs: true },
            },
          },
        }),
        prisma.device.count({ where }),
      ]);

      return NextResponse.json({
        code: 200,
        message: 'Success',
        data: {
          list: devices,
          total,
          page,
          pageSize,
          totalPages: Math.ceil(total / pageSize),
        },
      });

    } catch (error) {
      logger.error('Failed to fetch devices', error);
      return NextResponse.json(
        { code: 500, message: 'Internal server error', data: null },
        { status: 500 }
      );
    }
  }
  ```

### Task 4: 设备详情查询 API - GET /api/v1/devices/[id] (AC: #3)

- [ ] 创建动态路由: `app/api/v1/devices/[id]/route.ts`
  ```typescript
  import { NextRequest, NextResponse } from 'next/server';
  import { prisma } from '@/lib/db/prisma';
  import logger from '@/lib/logger';

  export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
  ) {
    try {
      const device = await prisma.device.findUnique({
        where: { deviceId: params.id },
        include: {
          sensorConfigs: {
            orderBy: [
              { groupId: 'asc' },
              { sensorId: 'asc' },
            ],
          },
          thresholdConfig: true,
          alarms: {
            where: { acknowledged: false },
            orderBy: { createdAt: 'desc' },
            take: 5,
          },
        },
      });

      if (!device) {
        return NextResponse.json(
          { code: 404, message: 'Device not found', data: null },
          { status: 404 }
        );
      }

      return NextResponse.json({
        code: 200,
        message: 'Success',
        data: device,
      });

    } catch (error) {
      logger.error(`Failed to fetch device ${params.id}`, error);
      return NextResponse.json(
        { code: 500, message: 'Internal server error', data: null },
        { status: 500 }
      );
    }
  }
  ```

### Task 5: 设备信息更新 API - PUT /api/v1/devices/[id] (AC: #4)

- [ ] 实现更新路由
  ```typescript
  // 添加到 app/api/v1/devices/[id]/route.ts
  import { updateDeviceSchema } from '@/lib/validations/device';

  export async function PUT(
    request: NextRequest,
    { params }: { params: { id: string } }
  ) {
    try {
      const body = await request.json();
      const validated = updateDeviceSchema.parse(body);

      // 检查设备是否存在
      const existing = await prisma.device.findUnique({
        where: { deviceId: params.id },
      });

      if (!existing) {
        return NextResponse.json(
          { code: 404, message: 'Device not found', data: null },
          { status: 404 }
        );
      }

      // 更新设备
      const device = await prisma.$transaction(async (tx) => {
        const updated = await tx.device.update({
          where: { deviceId: params.id },
          data: validated,
        });

        // 记录操作日志
        await tx.operationLog.create({
          data: {
            deviceId: params.id,
            action: 'UPDATE_DEVICE',
            details: validated,
            ipAddress: request.ip || null,
          },
        });

        return updated;
      });

      logger.info(`Device updated: ${params.id}`);

      return NextResponse.json({
        code: 200,
        message: 'Device updated successfully',
        data: device,
      });

    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { code: 400, message: 'Validation error', data: error.errors },
          { status: 400 }
        );
      }

      logger.error(`Failed to update device ${params.id}`, error);
      return NextResponse.json(
        { code: 500, message: 'Internal server error', data: null },
        { status: 500 }
      );
    }
  }
  ```

### Task 6: 设备删除 API - DELETE /api/v1/devices/[id] (AC: #5)

- [ ] 实现删除路由
  ```typescript
  // 添加到 app/api/v1/devices/[id]/route.ts
  export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
  ) {
    try {
      // 检查设备是否存在
      const existing = await prisma.device.findUnique({
        where: { deviceId: params.id },
      });

      if (!existing) {
        return NextResponse.json(
          { code: 404, message: 'Device not found', data: null },
          { status: 404 }
        );
      }

      // 软删除（标记为删除状态）
      await prisma.$transaction(async (tx) => {
        await tx.device.update({
          where: { deviceId: params.id },
          data: { status: 'OFFLINE' },
        });

        // 记录操作日志
        await tx.operationLog.create({
          data: {
            deviceId: params.id,
            action: 'DELETE_DEVICE',
            details: { deletedAt: new Date().toISOString() },
            ipAddress: request.ip || null,
          },
        });
      });

      logger.info(`Device deleted: ${params.id}`);

      return NextResponse.json({
        code: 200,
        message: 'Device deleted successfully',
        data: { deviceId: params.id, deleted: true },
      });

    } catch (error) {
      logger.error(`Failed to delete device ${params.id}`, error);
      return NextResponse.json(
        { code: 500, message: 'Internal server error', data: null },
        { status: 500 }
      );
    }
  }
  ```

### Task 7: 设备配置更新 API - POST /api/v1/devices/[id]/config (AC: #6)

- [ ] 创建配置更新路由: `app/api/v1/devices/[id]/config/route.ts`
  ```typescript
  import { NextRequest, NextResponse } from 'next/server';
  import { prisma } from '@/lib/db/prisma';
  import { updateConfigSchema } from '@/lib/validations/device';
  import { publishConfig } from '@/lib/mqtt/client';
  import logger from '@/lib/logger';
  import { z } from 'zod';

  export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
  ) {
    try {
      const body = await request.json();
      const validated = updateConfigSchema.parse(body);

      // 检查设备是否存在
      const device = await prisma.device.findUnique({
        where: { deviceId: params.id },
        include: { thresholdConfig: true },
      });

      if (!device) {
        return NextResponse.json(
          { code: 404, message: 'Device not found', data: null },
          { status: 404 }
        );
      }

      // 验证阈值逻辑
      if (validated.ch4StartThreshold && validated.ch4StopThreshold) {
        if (validated.ch4StartThreshold >= validated.ch4StopThreshold) {
          return NextResponse.json(
            { code: 400, message: 'ch4StartThreshold must be less than ch4StopThreshold', data: null },
            { status: 400 }
          );
        }
      }

      // 更新配置（事务操作）
      const result = await prisma.$transaction(async (tx) => {
        // 1. 更新阈值配置
        const thresholdUpdate: any = {};
        if (validated.ch3Threshold !== undefined) thresholdUpdate.ch3Threshold = validated.ch3Threshold;
        if (validated.ch4StartThreshold !== undefined) thresholdUpdate.ch4StartThreshold = validated.ch4StartThreshold;
        if (validated.ch4StopThreshold !== undefined) thresholdUpdate.ch4StopThreshold = validated.ch4StopThreshold;
        if (validated.ch5Trigger35 !== undefined) thresholdUpdate.ch5Trigger35 = validated.ch5Trigger35;
        if (validated.ch5Trigger45 !== undefined) thresholdUpdate.ch5Trigger45 = validated.ch5Trigger45;
        if (validated.ch5Trigger55 !== undefined) thresholdUpdate.ch5Trigger55 = validated.ch5Trigger55;
        if (validated.ch5Duration !== undefined) thresholdUpdate.ch5Duration = validated.ch5Duration;
        if (validated.ch6Enabled !== undefined) thresholdUpdate.ch6Enabled = validated.ch6Enabled;
        if (validated.hysteresis !== undefined) thresholdUpdate.hysteresis = validated.hysteresis;

        if (Object.keys(thresholdUpdate).length > 0) {
          await tx.thresholdConfig.update({
            where: { deviceId: params.id },
            data: thresholdUpdate,
          });
        }

        // 2. 更新传感器配置
        if (validated.sensors && validated.sensors.length > 0) {
          for (const sensor of validated.sensors) {
            await tx.sensorConfig.updateMany({
              where: {
                deviceId: params.id,
                groupId: sensor.groupId,
                sensorId: sensor.sensorId,
              },
              data: {
                name: sensor.name,
                location: sensor.location,
                enabled: sensor.enabled,
              },
            });
          }
        }

        // 3. 记录操作日志
        await tx.operationLog.create({
          data: {
            deviceId: params.id,
            action: 'UPDATE_CONFIG',
            details: validated,
            ipAddress: request.ip || null,
          },
        });

        // 4. 获取更新后的完整配置
        const updatedConfig = await tx.thresholdConfig.findUnique({
          where: { deviceId: params.id },
        });

        return updatedConfig;
      });

      // 5. 下发配置到设备（异步，不阻塞响应）
      publishConfig(params.id, {
        ch3Threshold: result?.ch3Threshold,
        ch4StartThreshold: result?.ch4StartThreshold,
        ch4StopThreshold: result?.ch4StopThreshold,
        ch5Trigger35: result?.ch5Trigger35,
        ch5Trigger45: result?.ch5Trigger45,
        ch5Trigger55: result?.ch5Trigger55,
        ch5Duration: result?.ch5Duration,
        ch6Enabled: result?.ch6Enabled,
        hysteresis: result?.hysteresis,
        timestamp: Date.now(),
      });

      logger.info(`Device config updated: ${params.id}`);

      return NextResponse.json({
        code: 200,
        message: 'Configuration updated successfully',
        data: result,
      });

    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { code: 400, message: 'Validation error', data: error.errors },
          { status: 400 }
        );
      }

      logger.error(`Failed to update config for device ${params.id}`, error);
      return NextResponse.json(
        { code: 500, message: 'Internal server error', data: null },
        { status: 500 }
      );
    }
  }
  ```

### Task 8: API 文档和测试 (AC: #1-6)

- [ ] 创建 API 文档: `docs/device-api.md`
  ```markdown
  # 设备管理 API 文档

  ## 基础信息
  - Base URL: `/api/v1/devices`
  - Content-Type: `application/json`

  ## 接口列表

  ### 1. 注册设备
  ```
  POST /api/v1/devices
  ```

  **请求体:**
  ```json
  {
    "deviceId": "TH001",
    "name": "测试设备01",
    "location": "实验室A区",
    "firmwareVersion": "1.0.0"
  }
  ```

  **响应:**
  ```json
  {
    "code": 201,
    "message": "Device registered successfully",
    "data": {
      "id": 1,
      "deviceId": "TH001",
      "name": "测试设备01",
      "location": "实验室A区",
      "status": "OFFLINE",
      "firmwareVersion": "1.0.0",
      "createdAt": "2026-02-27T10:00:00Z"
    }
  }
  ```

  ### 2. 查询设备列表
  ```
  GET /api/v1/devices?page=1&pageSize=20&status=ONLINE&search=实验室
  ```

  **响应:**
  ```json
  {
    "code": 200,
    "message": "Success",
    "data": {
      "list": [...],
      "total": 100,
      "page": 1,
      "pageSize": 20,
      "totalPages": 5
    }
  }
  ```

  ### 3. 查询设备详情
  ```
  GET /api/v1/devices/TH001
  ```

  ### 4. 更新设备信息
  ```
  PUT /api/v1/devices/TH001
  ```

  **请求体:**
  ```json
  {
    "name": "新名称",
    "location": "新位置"
  }
  ```

  ### 5. 删除设备
  ```
  DELETE /api/v1/devices/TH001
  ```

  ### 6. 更新设备配置
  ```
  POST /api/v1/devices/TH001/config
  ```

  **请求体:**
  ```json
  {
    "ch3Threshold": 25.0,
    "ch4StartThreshold": 22.0,
    "ch4StopThreshold": 60.0,
    "ch5Duration": 120,
    "sensors": [
      { "groupId": 1, "sensorId": 1, "name": "主传感器", "enabled": true }
    ]
  }
  ```
  ```

- [ ] 创建测试脚本: `scripts/test-device-api.ts`
  ```typescript
  // API 测试脚本
  const BASE_URL = 'http://localhost:3000/api/v1';

  async function testDeviceAPI() {
    console.log('🧪 测试设备管理 API...\n');

    // 1. 注册设备
    console.log('1. 注册设备...');
    const createRes = await fetch(`${BASE_URL}/devices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deviceId: 'TEST001',
        name: '测试设备',
        location: '测试实验室',
      }),
    });
    console.log('  状态:', createRes.status);
    console.log('  响应:', await createRes.json());

    // 2. 查询列表
    console.log('\n2. 查询设备列表...');
    const listRes = await fetch(`${BASE_URL}/devices?page=1&pageSize=10`);
    console.log('  状态:', listRes.status);
    const listData = await listRes.json();
    console.log('  设备数:', listData.data.list.length);

    // 3. 查询详情
    console.log('\n3. 查询设备详情...');
    const detailRes = await fetch(`${BASE_URL}/devices/TEST001`);
    console.log('  状态:', detailRes.status);
    const detailData = await detailRes.json();
    console.log('  传感器配置数:', detailData.data.sensorConfigs.length);

    // 4. 更新配置
    console.log('\n4. 更新设备配置...');
    const configRes = await fetch(`${BASE_URL}/devices/TEST001/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ch3Threshold: 26.0,
        ch4StartThreshold: 20.0,
      }),
    });
    console.log('  状态:', configRes.status);

    // 5. 删除设备
    console.log('\n5. 删除设备...');
    const deleteRes = await fetch(`${BASE_URL}/devices/TEST001`, {
      method: 'DELETE',
    });
    console.log('  状态:', deleteRes.status);

    console.log('\n✅ API 测试完成');
  }

  testDeviceAPI().catch(console.error);
  ```

---

## Dev Notes

### 技术架构决策

#### 为什么选择 Next.js API Routes 而非独立 Express 服务

根据技术规范(tech-spec-iot-temperature-control-system.md),本项目采用 **Next.js 14+ 全栈架构**:

**优势:**
1. **开发效率**: 前后端共享 TypeScript 类型,端到端类型安全
2. **部署简化**: 单一应用部署,无需维护多个服务
3. **代码复用**: 共享 validation schemas, utilities
4. **SSR 支持**: API 和页面在同一运行时

**对比独立后端:**

| 特性 | Next.js API Routes | Express 独立服务 |
|------|-------------------|------------------|
| 类型安全 | ✅ 共享类型 | ⚠️ 需手动同步 |
| 部署复杂度 | ✅ 单应用 | ⚠️ 多服务编排 |
| 性能 | ⚠️ Serverless 冷启动 | ✅ 常驻进程 |
| 灵活性 | ⚠️ 受限于 Next.js | ✅ 完全控制 |

**决策**: 使用 Next.js API Routes,满足本项目规模需求(单工厂场景)。

#### Prisma 事务处理策略

**关键操作使用事务:**
- 设备注册: 创建设备 + 传感器配置 + 阈值配置
- 配置更新: 更新阈值 + 传感器 + 记录日志

**事务隔离级别:**
- 默认 `ReadCommitted` 足够
- 无需 `Serializable`（无高并发竞争场景）

#### MQTT 配置下发机制

**异步下发策略:**
```typescript
// 配置更新后立即响应用户
// MQTT 下发异步执行,失败记录日志但不影响 API 响应
publishConfig(deviceId, config); // 非阻塞
```

**原因:**
1. 设备可能离线,同步等待会导致 API 超时
2. 配置会持久化到数据库,设备上线后会同步
3. 前端可通过 WebSocket 接收配置确认

### 前置 Story 依赖

**Story 3.1: 后端框架搭建**
- ✅ Next.js 14 项目结构
- ✅ TypeScript 严格模式
- ✅ Winston 日志系统
- ✅ 统一错误处理

**Story 3.2: 数据库设计与实现**
- ✅ Prisma Client (`lib/db/prisma.ts`)
- ✅ PostgreSQL 表结构 (devices, sensor_configs, threshold_configs)
- ✅ 数据库连接配置

**集成要点:**
- Prisma Client 导出位置: `lib/db/prisma.ts`
- 日志系统: `lib/logger.ts` (Winston)
- 环境变量: `.env.local` 中 `DATABASE_URL`

### 架构约束与规范

**来源: architecture.md#API接口设计**

#### RESTful API 规范

1. **URL 设计:**
   - 资源名使用复数: `/devices` 而非 `/device`
   - 资源 ID 放在路径: `/devices/{id}`
   - 动作使用 HTTP 方法: GET/POST/PUT/DELETE

2. **响应格式:**
   ```typescript
   {
     code: number,      // HTTP 状态码或业务码
     message: string,   // 可读消息
     data: any,         // 响应数据
   }
   ```

3. **错误处理:**
   - 400: 请求参数错误
   - 404: 资源不存在
   - 409: 资源冲突（如重复 device_id）
   - 500: 服务器内部错误

#### 数据库表关系

**来源: architecture.md#数据库设计 + Story 3.2**

```
device (1) ──── (*) sensor_config
       (1) ──── (1) threshold_config
       (1) ──── (*) alarm
       (1) ──── (*) operation_log
```

**级联规则:**
- 删除设备: 级联删除 sensor_configs, threshold_config
- 保留 alarms, operation_logs（审计需求）

### 控制逻辑与设备管理的关系

**来源: epics-and-stories.md#Story-2.4 + architecture.md#控制逻辑设计**

设备管理服务需要管理以下控制参数:

| 控制通道 | 数据库字段 | 配置范围 | 默认值 |
|---------|-----------|---------|--------|
| CH3 报警 | ch3Threshold | -40~85℃ | 25℃ |
| CH4 启动 | ch4StartThreshold | -40~85℃ | 22℃ |
| CH4 停止 | ch4StopThreshold | -40~85℃ | 60℃ |
| CH5 触发 | ch5Trigger35/45/55 | true/false | false |
| CH5 时长 | ch5Duration | 1~600秒 | 120秒 |
| CH6 使能 | ch6Enabled | true/false | true |
| 滞回值 | hysteresis | 0~10℃ | 2℃ |

**验证规则:**
- ch4StartThreshold < ch4StopThreshold（启动温度必须低于停止温度）
- 所有温度值在传感器测量范围内（-40~85℃）

### Project Structure Notes

本 Story 创建的文件结构:

```
/Users/sunjunzhao/innev/projects/iot-home/
├── app/
│   └── api/
│       └── v1/
│           ├── devices/
│           │   ├── route.ts           # (新建) 设备列表/注册
│           │   └── [id]/
│           │       ├── route.ts       # (新建) 详情/更新/删除
│           │       └── config/
│           │           └── route.ts   # (新建) 配置更新
│           └── health/
│               └── route.ts           # (已存在)
├── lib/
│   ├── validations/
│   │   └── device.ts                  # (新建) Zod 验证 Schema
│   ├── mqtt/
│   │   └── client.ts                  # (新建) MQTT 客户端
│   ├── db/
│   │   └── prisma.ts                  # (已存在)
│   └── logger.ts                      # (已存在)
├── docs/
│   └── device-api.md                  # (新建) API 文档
└── scripts/
    └── test-device-api.ts             # (新建) 测试脚本
```

### 与 Story 3.2 的集成点

| Story 3.2 组件 | 本 Story 如何使用 |
|---------------|------------------|
| Prisma Client | 所有数据库操作通过 `lib/db/prisma.ts` |
| Device 模型 | CRUD 操作的主要实体 |
| SensorConfig 模型 | 创建设备时自动生成,支持更新 |
| ThresholdConfig 模型 | 创建设备时自动生成,支持更新 |
| OperationLog 模型 | 记录所有写操作日志 |

### 测试要求

**单元测试:**
- [ ] 测试 Zod Schema 验证
- [ ] 测试 Prisma 查询构建
- [ ] 测试错误处理逻辑

**集成测试:**
- [ ] 测试完整 CRUD 流程
- [ ] 测试配置下发到 MQTT
- [ ] 测试事务回滚（模拟失败场景）

**API 测试:**
- [ ] 使用测试脚本验证所有端点
- [ ] 测试边界条件（空值、超长字符串等）
- [ ] 测试并发操作（重复注册）

### 后续 Story 依赖

**本 Story 完成后,后续 Story 可以开始:**

- **Story 3.4: 温度数据服务**
  - 依赖: 设备存在性验证（查询设备列表）
  - 使用: Device 模型关联温度数据

- **Story 3.5: MQTT 消息处理服务**
  - 依赖: 设备注册信息（验证设备合法性）
  - 使用: ThresholdConfig 获取阈值进行告警判断

- **Story 4.2: 监控仪表盘**
  - 依赖: 设备列表 API、设备详情 API
  - 使用: 展示设备状态和传感器数据

### 安全检查清单

- [ ] 所有输入使用 Zod 验证
- [ ] 设备 ID 格式限制（防止注入）
- [ ] 敏感操作记录日志（创建、删除、配置变更）
- [ ] 删除操作为软删除（保留审计记录）
- [ ] MQTT 配置下发不包含敏感信息
- [ ] API 响应不包含内部错误详情（生产环境）

### References

- **[Source: _bmad-output/planning-artifacts/epics-and-stories.md#Epic-3-Story-3.3]**
  - 原始用户故事和验收标准
  - API 列表: POST/GET/PUT/DELETE /devices

- **[Source: _bmad-output/planning-artifacts/architecture.md#API接口设计]**
  - RESTful API 规范
  - 请求/响应格式定义
  - 错误处理规范

- **[Source: _bmad-output/planning-artifacts/architecture.md#数据库设计]**
  - PostgreSQL 表结构
  - 表关系和约束

- **[Source: _bmad-output/implementation-artifacts/3-2-database-design.md]**
  - Prisma Schema 定义
  - 模型关系和枚举类型

- **[Source: _bmad-output/implementation-artifacts/tech-spec-iot-temperature-control-system.md]**
  - Next.js 14 全栈架构
  - 技术栈选型理由
  - MQTT 通信协议

- **[Web Research: Next.js 14 API Routes Best Practices]**
  - App Router 下的 API 定义
  - 动态路由参数处理
  - 错误处理模式

- **[Web Research: Prisma 5.x CRUD Patterns]**
  - 事务处理最佳实践
  - 关系查询优化
  - 批量操作性能

- **[Web Research: Zod Validation]**
  - Schema 定义模式
  - 错误格式化
  - TypeScript 类型推断

---

## Dev Agent Record

### Agent Model Used

(待开发 Agent 填写)

### Debug Log References

(待开发过程中填写)

### Completion Notes List

(待开发完成后填写)

### File List

**预期创建的文件:**

```
/Users/sunjunzhao/innev/projects/iot-home/
├── app/api/v1/devices/
│   ├── route.ts                       # (新建)
│   └── [id]/
│       ├── route.ts                   # (新建)
│       └── config/
│           └── route.ts               # (新建)
├── lib/
│   ├── validations/
│   │   └── device.ts                  # (新建)
│   └── mqtt/
│       └── client.ts                  # (新建)
├── docs/
│   └── device-api.md                  # (新建)
└── scripts/
    └── test-device-api.ts             # (新建)
```

**预期修改的文件:**

- `package.json` - 添加 zod, mqtt 依赖
- `.env.local` - 添加 MQTT_BROKER_URL

---

**Story 状态:** ready-for-dev (完整上下文已创建,可以开始开发)

**创建时间:** 2026-02-27

**最后更新:** 2026-02-27
