---
title: 'IoT温度控制系统技术规范'
slug: 'iot-temperature-control-system'
created: '2026-02-27'
status: 'ready-for-dev'
stepsCompleted: [1, 2, 3, 4]
tech_stack:
  - ESP32-S3
  - LoRa
  - WiFi
  - Next.js (Backend API)
  - Vite + React (Frontend)
  - MQTT
  - InfluxDB
  - PostgreSQL
  - Prisma
files_to_modify:
  - firmware/controller/src/main.cpp
  - firmware/controller/src/lora_manager.cpp
  - firmware/controller/src/control_logic.cpp
  - firmware/controller/src/relay_control.cpp
  - firmware/controller/src/wifi_manager.cpp
  - firmware/controller/src/mqtt_client.cpp
  - web/app/api/mqtt/route.ts
  - web/app/api/sensors/route.ts
  - web/app/api/control/route.ts
  - web/app/dashboard/page.tsx
code_patterns:
  - Arduino Framework (ESP32)
  - Next.js App Router
  - MQTT over WebSocket
  - State Machine Pattern
  - Circular Buffer for Data Cache
test_patterns:
  - Unit tests for control logic
  - Integration tests for end-to-end flow
  - Field tests with actual hardware
---

# Tech-Spec: IoT温度控制系统

**Created:** 2026-02-27

## Overview

### Problem Statement

开发一套无线温度检测控制系统，用于管道恒温控制。系统需要：
1. 多组（每组4路）无线温度传感器实时监测管道温度
2. 根据温度阈值自动控制热泵水循环系统（CH4）、滑油泵（CH5）、充电接触器（CH6）
3. 低温报警（CH3警示灯）
4. 本地局域网内的远程监控（Web/APP/桌面客户端）

### Solution

采用三层架构：
- **边缘层**：ESP32-S3 现场控制器 + LoRa 无线传感器网络
- **传输层**：WiFi 连接现场控制器到机房监控中心
- **应用层**：基于 Web 技术的监控面板（浏览器/移动端/桌面端）

控制逻辑完全在本地局域网执行，确保断网时系统仍能自主运行。

### Scope

**In Scope:**
- 硬件：ESP32-S3 控制器、继电器控制模块、**采购的 LoRa 温度传感器节点**
- 固件：LoRa 通信、控制逻辑（CH3/CH4/CH5/CH6）
- 后端：Next.js API Routes、MQTT Broker、数据存储
- 前端：**Vite + React + TypeScript**（Web + 响应式移动端）
- 桌面客户端：**Tauri + React**（轻量级替代 Electron）
- 通信协议：LoRa（传感器→控制器）、WiFi/MQTT（控制器→机房）

**架构变更说明：**
- 前端从 Next.js 改为 **Vite + React 18**
- 前后端完全分离：后端 (Next.js API) + 前端 (Vite SPA)
- 前端通过 Axios 调用后端 REST API
- 前端通过 MQTT.js 订阅实时数据

**Out of Scope:**
- 云端服务（完全本地局域网部署）
- 第三方系统集成
- 高级数据分析/机器学习
- 多租户/权限管理（单工厂场景）

## Context for Development

### 控制逻辑详细规范

#### CH3 - 低温报警（警示灯）
- 检测温度 ≤ 25℃ 时，启动警示灯
- 警示灯开启不影响充电（CH6可工作）

#### CH4 - 水泵接触器控制
- **启动条件**：4个检测温度的最小值 ≤ 22℃
- **停止条件**：4个检测温度的最小值 ≥ 60℃
- 受最低检测温度控制

#### CH5 - 滑油泵接触器控制
- **互锁条件**：必须在水泵接触器（CH4）启动后才允许工作
- **启动时间点**：
  - 水温达到 35℃ 时启动一次（工作2分钟）
  - 水温达到 45℃ 时启动一次（工作2分钟）
  - 水温达到 55℃ 时启动一次（工作2分钟）
- **工作时间**：每次启动持续2分钟后自动停止

#### CH6 - 充电接触器控制
- **工作条件**：当 CH4 和 CH5 都不工作时，允许动作
- **特殊规则**：CH3 警示灯开启时，也可以充电

### 技术栈

| 层级 | 技术选型 | 说明 |
|------|----------|------|
| 控制器 | ESP32-S3 | 双核240MHz，WiFi+蓝牙，充足GPIO |
| 传感器通信 | LoRa (SX1276/RFM95W) | 433/868MHz，远距离，低功耗 |
| **传感器节点** | **采购成品** | **支持LoRa的温度传感器模块** |
| 机房通信 | WiFi (802.11n) | 现有网络基础设施 |
| 应用协议 | MQTT | 轻量级，发布/订阅，适合IoT |
| **后端框架** | **Next.js 14 + TypeScript** | **API Routes，Server Actions** |
| **前端框架** | **Vite + React 18 + TypeScript** | **极速构建，HMR，现代React** |
| 数据库 | InfluxDB 2.x + PostgreSQL 15 | 时序数据 + 关系数据 |
| ORM | Prisma | 类型安全的数据库访问 |
| 状态管理 | Zustand | 轻量级状态管理 |
| UI组件 | Radix UI + Tailwind CSS | 可访问性 + 快速样式 |
| HTTP客户端 | Axios | REST API 通信 |
| **桌面端** | **Tauri + React** | **Rust核心，轻量快速，替代Electron** |
| 移动端 | PWA (Vite + React) | 响应式设计，可安装为App |

### 系统架构

```
┌─────────────────────────────────────────────────────────────┐
│                        机房监控中心                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Web面板    │  │   手机APP    │  │  桌面客户端   │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         └─────────────────┼─────────────────┘              │
│                           │ WiFi/MQTT                      │
│                    ┌──────┴──────┐                        │
│                    │ MQTT Broker │                        │
│                    │  + API服务  │                        │
│                    └──────┬──────┘                        │
└───────────────────────────┼─────────────────────────────────┘
                            │ WiFi
┌───────────────────────────┼─────────────────────────────────┐
│                      现场控制器                             │
│                    ESP32-S3                                │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │   LoRa      │  │  控制逻辑    │  │   WiFi      │        │
│  │  接收模块    │  │  CH3/4/5/6  │  │  发送模块    │        │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘        │
│         │                │                 │              │
│         └────────────────┴─────────────────┘              │
│                          │                                 │
│  ┌─────────────┐  ┌──────┴──────┐  ┌─────────────┐        │
│  │  CH3警示灯  │  │ CH4水泵接触器│  │ CH5滑油泵   │        │
│  │  继电器输出  │  │  继电器输出  │  │ 继电器输出   │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
│  ┌─────────────┐                                            │
│  │ CH6充电接触器│                                            │
│  │  继电器输出  │                                            │
│  └─────────────┘                                            │
└─────────────────────────────────────────────────────────────┘
                            │ LoRa (433/868MHz)
┌───────────────────────────┼─────────────────────────────────┐
│                      传感器节点 × N                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │   LoRa      │  │  DS18B20    │  │  STM32L0    │         │
│  │  发送模块    │  │  温度传感器  │  │   低功耗MCU  │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
│                                                              │
│  【采购的 LoRa 温度传感器节点，每组4个，多组部署】              │
└─────────────────────────────────────────────────────────────┘
```

## Context for Development

### Codebase Patterns

- 嵌入式固件：Arduino Framework (ESP32/Arduino Core)
- **后端：Next.js 14+ API Routes + TypeScript**
- **前端：Vite + React 18 + TypeScript + TailwindCSS**
- **状态管理：Zustand (前端)**
- **HTTP客户端：Axios (前端调用后端API)**
- **桌面端：Tauri + React（Rust核心，轻量级）**
- 通信：MQTT over WebSocket (浏览器端)
- 数据库：InfluxDB 客户端直接查询

### 文件结构

```
iot-home/
├── firmware/
│   └── controller/          # ESP32-S3 现场控制器（唯一固件）
│       ├── src/
│       │   ├── main.cpp
│       │   ├── lora_manager.cpp      # LoRa 接收（采购传感器数据）
│       │   ├── control_logic.cpp     # CH3/4/5/6 控制逻辑
│       │   ├── relay_control.cpp     # 继电器驱动
│       │   ├── wifi_manager.cpp
│       │   └── mqtt_client.cpp
│       ├── include/
│       └── platformio.ini
├── backend/                 # Next.js 后端服务
│   ├── src/
│   │   ├── app/api/         # API Routes
│   │   │   ├── v1/devices/
│   │   │   ├── v1/sensors/
│   │   │   └── v1/control/
│   │   └── lib/
│   │       ├── db/          # Prisma + InfluxDB
│   │       └── mqtt/        # MQTT 客户端
│   ├── docker-compose.yml   # PostgreSQL + InfluxDB
│   └── package.json
├── web/                     # Vite + React 前端应用
│   ├── src/
│   │   ├── pages/           # 页面组件
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Devices.tsx
│   │   │   └── Settings.tsx
│   │   ├── components/      # 可复用组件
│   │   ├── stores/          # Zustand 状态管理
│   │   ├── hooks/           # 自定义 Hooks
│   │   ├── lib/
│   │   │   ├── api.ts       # Axios 配置
│   │   │   └── mqtt.ts      # MQTT 客户端
│   │   └── App.tsx          # 根组件
│   ├── index.html
│   ├── vite.config.ts       # Vite 配置
│   └── package.json
├── desktop/                 # Tauri + React 桌面客户端
│   ├── src/
│   │   └── App.tsx          # 复用 web/src 组件
│   ├── src-tauri/           # Rust Tauri 配置
│   └── package.json
├── mqtt-broker/
│   └── mosquitto.conf       # MQTT Broker 配置
└── docs/
    ├── sensor-integration.md  # 采购传感器集成指南
    └── hardware/
```

### Technical Decisions

1. **LoRa 而非 Zigbee**：工厂环境可能有金属遮挡，LoRa 穿透力更强
2. **ESP32-S3 而非 STM32+WiFi模块**：集成度高，开发快，成本低
3. **MQTT 而非 HTTP**：实时性好，带宽占用低，适合IoT场景
4. **本地部署 而非 云端**：工厂内网安全要求，断网自治需求
5. **前后端分离 而非 全栈单体**：职责清晰，独立部署，技术栈灵活
6. **Vite + React 而非 Next.js 前端**：
   - 纯前端 SPA，构建更快
   - 与后端完全解耦
   - 可部署到 CDN
   - 更适合 IoT 监控面板场景
7. **Tauri 而非 Electron**：Rust核心，包体积小（~5MB vs ~100MB），启动快，内存占用低
8. **采购传感器 而非 自研**：降低硬件开发风险，加快项目进度

## Implementation Plan

### Phase 1: 硬件与基础架构 (Week 1)

**Task 1.1: ESP32-S3 开发环境搭建**
- [ ] 安装 PlatformIO 和 ESP32 Arduino Core
- [ ] 创建 `firmware/controller/platformio.ini`
- [ ] 配置分区表（包含 SPIFFS 用于数据缓存）
- [ ] 验证基础编译和烧录

**Task 1.2: LoRa 模块集成**
- [ ] 采购 LoRa 模块 (SX1276/RFM95W)
- [ ] 实现 `lora_manager.cpp` - 基础收发功能
- [ ] 定义传感器数据包格式（传感器ID + 温度 + 电量 + 时间戳）
- [ ] 测试与采购的 LoRa 温度传感器通信

**Task 1.3: 继电器控制硬件**
- [ ] 设计继电器驱动电路（CH3/CH4/CH5/CH6）
- [ ] 实现 `relay_control.cpp` - 继电器开关控制
- [ ] 添加硬件互锁电路（CH5依赖CH4）
- [ ] 测试继电器响应

### Phase 2: 控制逻辑核心 (Week 2)

**Task 2.1: 传感器数据管理**
- [ ] 实现传感器数据接收和解析
- [ ] 维护4组×4路的传感器状态表
- [ ] 计算每组的最小/最大/平均温度
- [ ] 实现传感器故障检测（超时未收到数据）

**Task 2.2: CH4 水泵控制逻辑**
- [ ] 实现 `control_logic.cpp` - CH4 状态机
- [ ] 启动条件：T_min ≤ 22℃
- [ ] 停止条件：T_min ≥ 60℃
- [ ] 添加 hysteresis 防止频繁启停

**Task 2.3: CH5 滑油泵控制逻辑**
- [ ] 实现 35/45/55℃ 窗口检测
- [ ] 添加"窗口错过检测"逻辑（温度跳变处理）
- [ ] 实现 2分钟定时控制
- [ ] 实现 CH4 互锁检查

**Task 2.4: CH3/CH6 控制逻辑**
- [ ] CH3：25℃ 警示灯控制
- [ ] CH6：充电接触器控制（CH4+CH5空闲时允许）
- [ ] 实现紧急停止功能（所有输出关闭）

**Task 2.5: 断网自治实现**
- [ ] 实现本地 RTC 时钟（DS3231）
- [ ] 实现 SPIFFS 数据缓存（循环缓冲区）
- [ ] 设计缓存数据格式（带时间戳）
- [ ] 实现网络状态检测

### Phase 3: 通信与后端 (Week 3)

**Task 3.1: WiFi 和 MQTT 连接**
- [ ] 实现 `wifi_manager.cpp` - WiFi 连接管理
- [ ] 实现 `mqtt_client.cpp` - MQTT 客户端
- [ ] 配置 MQTT Broker（Mosquitto）
- [ ] 实现断线重连逻辑

**Task 3.2: 数据同步机制**
- [ ] 实现实时数据发布（每10秒）
- [ ] 实现缓存数据批量上传（重连后）
- [ ] 添加数据完整性校验
- [ ] 实现时间同步（NTP）

**Task 3.3: Next.js 后端 API**
- [ ] 创建 `web/app/api/mqtt/route.ts` - MQTT WebSocket 桥接
- [ ] 创建 `web/app/api/sensors/route.ts` - 传感器数据查询
- [ ] 创建 `web/app/api/control/route.ts` - 远程控制接口
- [ ] 集成 InfluxDB 客户端

### Phase 4: 前端与监控 (Week 4)

**Task 4.1: 监控面板 UI**
- [ ] 创建仪表盘页面 (`web/app/dashboard/page.tsx`)
- [ ] 实现实时温度显示（WebSocket）
- [ ] 实现 CH3/CH4/CH5/CH6 状态显示
- [ ] 添加历史数据图表（Recharts）

**Task 4.2: 控制界面**
- [ ] 实现远程手动控制（覆盖自动逻辑）
- [ ] 实现阈值配置界面
- [ ] 添加紧急停止按钮
- [ ] 实现操作日志显示

**Task 4.3: 告警与通知**
- [ ] 实现告警规则引擎
- [ ] 添加浏览器通知
- [ ] 实现告警历史记录
- [ ] 添加告警静音功能

### Phase 5: 桌面客户端与部署 (Week 5)

**Task 5.1: Tauri 桌面客户端**
- [ ] 初始化 Tauri 项目
- [ ] 复用 Next.js 前端代码
- [ ] 配置原生菜单和快捷键
- [ ] 打包测试

**Task 5.2: 部署配置**
- [ ] 创建 `docker-compose.yml`（InfluxDB + Mosquitto）
- [ ] 编写部署文档
- [ ] 配置 systemd 服务（自动启动）
- [ ] 实现日志轮转

**Task 5.3: 传感器采购规格书**
- [ ] 编写 LoRa 温度传感器采购规格
- [ ] 定义通信协议要求
- [ ] 明确防护等级和供电要求
- [ ] 提供供应商评估清单

---

## Acceptance Criteria

### 功能验收

- [ ] **AC 1:** Given 4个传感器温度分别为 24/26/18/25℃，when 系统运行，then CH4水泵启动（因为最低值18℃ ≤ 22℃）

- [ ] **AC 2:** Given CH4水泵运行中，when 温度上升至 35℃，then CH5滑油泵启动2分钟后自动停止

- [ ] **AC 3:** Given 温度从34℃快速跳至36℃，when 系统检测，then 识别窗口错过并记录日志

- [ ] **AC 4:** Given CH4和CH5都停止，when 系统检查，then CH6充电接触器允许动作

- [ ] **AC 5:** Given 温度 ≤ 25℃，when 系统运行，then CH3警示灯启动，且CH6仍可充电

- [ ] **AC 6:** Given 用户点击紧急停止，when 执行，then 所有继电器（CH3/4/5/6）立即断开

### 可靠性验收

- [ ] **AC 7:** Given WiFi连接断开，when 控制器运行，then 本地控制逻辑继续执行，数据缓存到本地

- [ ] **AC 8:** Given WiFi恢复连接，when 检测到网络可用，then 自动重连MQTT并批量上传缓存数据

- [ ] **AC 9:** Given 某个传感器离线超过5分钟，when 系统检测，then 标记该传感器故障并告警

### 性能验收

- [ ] **AC 10:** Given 16个传感器同时上报，when 数据处理，then 控制逻辑响应时间 < 1秒

- [ ] **AC 11:** Given 网络断开24小时，when 查看缓存，then 本地存储可保存至少24小时数据（循环覆盖）

### 集成验收

- [ ] **AC 12:** Given 浏览器访问监控面板，when 打开页面，then 实时显示所有传感器温度和控制状态

- [ ] **AC 13:** Given 用户远程操作，when 点击控制按钮，then 命令通过MQTT下发到控制器并在3秒内生效

---

## Additional Context

### Dependencies

**硬件依赖：**
- ESP32-S3 开发板
- LoRa 模块 (SX1276/RFM95W，433MHz或868MHz根据当地法规)
- 继电器模块（4路，支持AC 220V/10A）
- 采购的 LoRa 温度传感器（需支持自定义协议）
- RTC 模块 (DS3231)

**软件依赖：**
- PlatformIO Core >= 6.0
- ESP32 Arduino Core >= 2.0.0
- Node.js >= 18.0
- Mosquitto MQTT Broker >= 2.0
- InfluxDB >= 2.0
- Next.js 14+
- Tauri >= 1.5

**开发工具：**
- VS Code + PlatformIO 插件
- Arduino IDE（备用）
- MQTT Explorer（调试）
- InfluxDB CLI

### Testing Strategy

**单元测试：**
- 控制逻辑状态机测试（模拟温度输入，验证状态转换）
- MQTT 消息编解码测试
- 数据缓存读写测试

**集成测试：**
- 传感器→控制器→MQTT→前端端到端测试
- 断网/重连场景测试
- 多传感器并发测试

**现场测试：**
- 实际温度变化响应测试
- 继电器负载测试（带实际水泵）
- 24小时连续运行稳定性测试

**测试工具：**
- Python 脚本模拟传感器数据
- MQTT.fx 或 mosquitto_pub/sub 测试消息流
- JMeter 压力测试（模拟大量传感器）

### Notes

**高风险项：**
1. **LoRa 通信稳定性：** 工厂环境可能有电磁干扰，需要实地测试信号覆盖
2. **传感器采购风险：** 成品传感器可能不支持自定义协议，需提前验证
3. **控制逻辑安全性：** 继电器控制涉及高压，需硬件互锁和软件双重保护

**已知限制：**
- LoRa 通信延迟：约 1-2 秒（取决于扩频因子设置）
- WiFi 覆盖范围：受限于工厂网络基础设施
- 数据精度：DS18B20 精度 ±0.5℃，工业场景可能需要更高精度传感器

**未来扩展：**
- 支持更多传感器类型（压力、流量等）
- 云端数据备份（可选）
- AI 预测性维护（基于历史数据训练模型）
- 移动端原生 App（当前 PWA 已满足基本需求）

**设计决策记录：**
1. **为什么选择 LoRa 而非 Zigbee：** 工厂金属遮挡严重，LoRa 穿透力更强
2. **为什么选择 Next.js 全栈：** 开发效率高，一套代码前后端复用
3. **为什么选择 Tauri 而非 Electron：** 包体积小（~5MB vs ~100MB），适合工控机
4. **为什么采购传感器而非自研：** 降低硬件开发风险，加快项目进度

## Additional Context

### Dependencies

- ESP32 Arduino Core >= 2.0.0
- Node.js >= 18.0
- Mosquitto MQTT Broker >= 2.0
- InfluxDB >= 2.0

### Testing Strategy

- 单元测试：控制逻辑模拟测试
- 集成测试：传感器→控制器→机房端到端测试
- 现场测试：实际环境部署验证

### Notes

- 控制逻辑必须考虑故障安全（Fail-Safe）
- LoRa 通信需要处理丢包、重传、冲突
- 考虑未来扩展：更多传感器、更多控制通道
