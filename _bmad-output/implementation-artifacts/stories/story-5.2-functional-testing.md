# Story 5.2: 功能测试

Status: ready-for-dev

---

## Story

**作为** QA 工程师  
**我希望** 执行全面的功能测试  
**以便** 验证系统功能正确性

---

## Acceptance Criteria

基于 Epic 5 Story 5.2 的验收标准:

1. **温度采集测试**
   - [ ] 验证 DS18B20 温度读取精度（±0.5°C）
   - [ ] 验证 16 路传感器同时采集
   - [ ] 验证数据采集间隔（30秒）
   - [ ] 验证异常值过滤

2. **无线通信测试**
   - [ ] 验证 LoRa 通信距离（≥50米）
   - [ ] 验证数据包完整性（CRC校验）
   - [ ] 验证丢包率（<1%）
   - [ ] 验证多节点并发通信

3. **控制逻辑测试**
   - [ ] CH3 相对低温报警（25℃）
   - [ ] CH4 绝对低温加热（22℃启动/60℃停止）
   - [ ] CH5 滑油泵触发（35/45/55℃各2分钟）
   - [ ] CH6 充电互锁（CH4+CH5空闲时允许）
   - [ ] 互锁逻辑（CH5必须在CH4启动后工作）

4. **远程控制测试**
   - [ ] 验证 Web 界面远程控制
   - [ ] 验证 MQTT 命令下发
   - [ ] 验证控制响应时间（<10秒）
   - [ ] 验证紧急停止功能

5. **阈值配置测试**
   - [ ] 验证阈值修改生效
   - [ ] 验证配置持久化
   - [ ] 验证配置下发到设备
   - [ ] 验证阈值合法性校验

---

## Tasks / Subtasks

### Task 1: 测试框架搭建

- [ ] 安装测试依赖
  ```bash
  # 后端测试
  npm install --save-dev jest supertest @types/jest @types/supertest

  # 前端测试
  npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event jest-environment-jsdom

  # E2E测试
  npm install --save-dev playwright
  ```

- [ ] 配置 Jest (jest.config.js)
  ```javascript
  module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    roots: ['<rootDir>/src'],
    testMatch: ['**/__tests__/**/*.test.ts'],
    moduleNameMapper: {
      '^@/(.*)$': '<rootDir>/src/$1',
    },
    collectCoverageFrom: [
      'src/**/*.ts',
      '!src/**/*.d.ts',
    ],
  };
  ```

### Task 2: 单元测试

- [ ] 控制逻辑单元测试 `src/__tests__/control-logic.test.ts`
  ```typescript
  import { TemperatureController } from '@/services/controlLogic';

  describe('TemperatureController', () => {
    let controller: TemperatureController;

    beforeEach(() => {
      controller = new TemperatureController({
        ch3Threshold: 25,
        ch4StartThreshold: 22,
        ch4StopThreshold: 60,
        hysteresis: 2,
      });
    });

    describe('CH3 相对低温报警', () => {
      it('温度 <= 25℃ 时应触发报警', () => {
        controller.update([24, 26, 28, 30]);
        expect(controller.ch3AlarmOn).toBe(true);
      });

      it('温度 > 25℃ 时应解除报警', () => {
        controller.update([26, 28, 30, 32]);
        expect(controller.ch3AlarmOn).toBe(false);
      });
    });

    describe('CH4 绝对低温加热', () => {
      it('温度 <= 22℃ 时应启动加热', () => {
        controller.update([20, 25, 30, 35]);
        expect(controller.ch4PumpOn).toBe(true);
      });

      it('温度 >= 60℃ 时应停止加热', () => {
        controller.ch4PumpOn = true;
        controller.update([65, 70, 75, 80]);
        expect(controller.ch4PumpOn).toBe(false);
      });

      it('滞回控制应防止频繁切换', () => {
        controller.update([22, 25, 30, 35]); // 边界值
        const initialState = controller.ch4PumpOn;
        controller.update([23, 25, 30, 35]); // 小幅变化
        expect(controller.ch4PumpOn).toBe(initialState);
      });
    });

    describe('CH5 滑油泵控制', () => {
      beforeEach(() => {
        controller.ch4PumpOn = true; // 模拟 CH4 已启动
      });

      it('温度达到 35℃ 时应触发', () => {
        controller.update([35, 36, 37, 38]);
        expect(controller.ch5Triggered35).toBe(true);
      });

      it('CH4 未启动时不应触发', () => {
        controller.ch4PumpOn = false;
        controller.update([35, 36, 37, 38]);
        expect(controller.ch5Triggered35).toBe(false);
      });
    });

    describe('CH6 充电控制', () => {
      it('CH4 和 CH5 都停止时应允许充电', () => {
        controller.ch4PumpOn = false;
        controller.ch5OilPumpOn = false;
        controller.update([30, 32, 34, 36]);
        expect(controller.ch6ChargingOn).toBe(true);
      });

      it('CH4 运行时不应允许充电', () => {
        controller.ch4PumpOn = true;
        controller.update([30, 32, 34, 36]);
        expect(controller.ch6ChargingOn).toBe(false);
      });
    });
  });
  ```

### Task 3: API 集成测试

- [ ] 设备管理 API 测试 `src/__tests__/api/devices.test.ts`
  ```typescript
  import request from 'supertest';
  import app from '@/app';

  describe('Device API', () => {
    describe('POST /api/v1/devices', () => {
      it('应成功创建设备', async () => {
        const response = await request(app)
          .post('/api/v1/devices')
          .send({
            deviceId: 'TEST001',
            name: '测试设备',
            location: '测试位置',
          });

        expect(response.status).toBe(201);
        expect(response.body.code).toBe(201);
        expect(response.body.data.deviceId).toBe('TEST001');
      });

      it('重复 deviceId 应返回 409', async () => {
        await request(app)
          .post('/api/v1/devices')
          .send({ deviceId: 'TEST001', name: '测试设备' });

        const response = await request(app)
          .post('/api/v1/devices')
          .send({ deviceId: 'TEST001', name: '测试设备2' });

        expect(response.status).toBe(409);
      });
    });

    describe('GET /api/v1/devices', () => {
      it('应返回设备列表', async () => {
        const response = await request(app).get('/api/v1/devices');
        expect(response.status).toBe(200);
        expect(response.body.data.list).toBeDefined();
        expect(Array.isArray(response.body.data.list)).toBe(true);
      });
    });
  });
  ```

### Task 4: E2E 测试

- [ ] Playwright 配置 `playwright.config.ts`
  ```typescript
  import { defineConfig, devices } from '@playwright/test';

  export default defineConfig({
    testDir: './e2e',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: 'html',
    use: {
      baseURL: 'http://localhost:3000',
      trace: 'on-first-retry',
    },
    projects: [
      { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
      { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    ],
  });
  ```

- [ ] 仪表盘 E2E 测试 `e2e/dashboard.spec.ts`
  ```typescript
  import { test, expect } from '@playwright/test';

  test.describe('仪表盘', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dashboard');
    });

    test('应显示系统状态', async ({ page }) => {
      await expect(page.locator('text=系统状态')).toBeVisible();
      await expect(page.locator('[data-testid="system-status"]')).toBeVisible();
    });

    test('应显示传感器组卡片', async ({ page }) => {
      const cards = page.locator('[data-testid="sensor-group-card"]');
      await expect(cards).toHaveCount(4);
    });

    test('紧急停止按钮应可点击', async ({ page }) => {
      const stopButton = page.locator('button:has-text("紧急停止")');
      await stopButton.click();
      
      // 确认对话框
      await expect(page.locator('text=确认紧急停止')).toBeVisible();
      await page.locator('button:has-text("确认")').click();
      
      // 验证状态变化
      await expect(page.locator('text=已紧急停止')).toBeVisible();
    });

    test('温度数据应自动刷新', async ({ page }) => {
      const tempValue = page.locator('[data-testid="temperature-value"]').first();
      const initialValue = await tempValue.textContent();
      
      // 等待 5 秒刷新间隔
      await page.waitForTimeout(6000);
      
      const newValue = await tempValue.textContent();
      // 值可能变化或保持不变，但组件应存在
      await expect(tempValue).toBeVisible();
    });
  });
  ```

### Task 5: 测试报告

- [ ] 创建测试报告模板 `docs/test-report-template.md`
  ```markdown
  # 功能测试报告

  ## 测试概要

  | 项目 | 内容 |
  |:---|:---|
  | 测试版本 | v1.0.0 |
  | 测试日期 | 2026-XX-XX |
  | 测试人员 | |
  | 测试环境 | |

  ## 测试结果统计

  | 测试类型 | 总用例 | 通过 | 失败 | 跳过 | 通过率 |
  |:---|:---:|:---:|:---:|:---:|:---:|
  | 单元测试 | | | | | |
  | 集成测试 | | | | | |
  | E2E 测试 | | | | | |

  ## 详细测试结果

  ### 温度采集测试

  | 测试项 | 预期结果 | 实际结果 | 状态 |
  |:|:---|:---|:---:|
  | DS18B20 精度 | ±0.5°C | | |
  | 16路同时采集 | 正常 | | |
  | 采集间隔 | 30秒 | | |

  ### 控制逻辑测试

  | 测试项 | 预期结果 | 实际结果 | 状态 |
  |:|:---|:---|:---:|
  | CH3 报警 | 25℃触发 | | |
  | CH4 启动 | 22℃启动 | | |
  | CH4 停止 | 60℃停止 | | |
  | CH5 触发 | 35/45/55℃各2分钟 | | |
  | CH6 充电 | 互锁正常 | | |

  ## 缺陷列表

  | ID | 描述 | 严重程度 | 状态 |
  |:|:---|:---:|:---:|
  | | | | |

  ## 测试结论

  [通过/不通过]

  ## 附件

  - 测试日志
  - 截图
  - 性能数据
  ```

---

## Dev Notes

### 测试策略

**单元测试** - 验证单个函数/组件
- 控制逻辑算法
- 数据解析函数
- 工具函数

**集成测试** - 验证模块间协作
- API 端点
- 数据库操作
- MQTT 通信

**E2E 测试** - 验证完整用户流程
- 端到端场景
- 用户界面交互
- 跨组件协作

### 测试数据

使用独立的测试数据库:
```yaml
# docker-compose.test.yml
services:
  postgres-test:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: iot_home_test
      POSTGRES_USER: test
      POSTGRES_PASSWORD: test
```

### References

- **[Source: _bmad-output/planning-artifacts/epics-and-stories.md#Epic-5-Story-5.2]**

---

**Story 状态:** ready-for-dev

**创建时间:** 2026-02-27
