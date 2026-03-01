# AGENTS.md

> 本文件为 AI Agent 提供项目背景、结构和编码规范指导。

## ⚡ 快速开始（新会话）

**如果你是新会话启动，请先阅读**:
- 📄 `RESUME.md` - 项目快速恢复指南
- 📊 `_bmad-output/PROJECT_STATE.md` - 详细项目状态

**常用命令**:
```bash
# 查看当前进度
cat _bmad-output/PROJECT_STATE.md

# 启动后端服务
cd backend && npm run dev

# 查看 Sprint 状态
cat _bmad-output/implementation-artifacts/sprint-status.yaml
```

**当前状态** (2026-02-27):
- ✅ Story 3.1 后端框架搭建 - 已完成
- ✅ Story 3.2 数据库设计与实现 - 已完成
- ✅ Story 3.3 设备管理服务 - 已完成
- ✅ Story 4.1 Web前端框架搭建 - 已完成
- ✅ Story 4.3 设备管理 UI - 已完成
- 📋 17个 Stories 等待开发
- 🎯 推荐下一步: Story 3.4 温度数据服务

## 项目概述

**项目名称**: 无线温度检测控制系统  
**项目代号**: iot-home  
**类型**: 物联网(IoT)嵌入式系统  
**目标**: 构建一个可靠、智能的管道恒温控制系统，防止管道冻损

### 核心价值
- 🌡️ **多路温度监测**: 支持 4 组 × 4 路 = 16 路无线温度传感器
- ⚡ **智能控制**: 相对低温报警 + 绝对低温自动加热
- 📱 **远程管理**: Web/App 远程监控和控制
- 🔒 **安全可靠**: 数据加密传输，7×24 小时稳定运行

---

## 项目结构

```
/private/innev/projects/iot-home/
├── _bmad/                          # BMAD 框架核心
│   ├── _config/                    # 全局配置
│   ├── core/                       # 核心模块
│   ├── bmm/                        # 业务建模模块
│   ├── bmb/                        # 构建模块
│   ├── cis/                        # 创意智能套件
│   ├── gds/                        # 游戏开发套件
│   └── tea/                        # 测试架构模块
│
├── _bmad-output/                   # BMAD 输出目录
│   ├── planning-artifacts/         # 规划文档
│   │   ├── product-requirements-document.md
│   │   ├── architecture.md
│   │   ├── epics-and-stories.md
│   │   └── project-context.md
│   ├── implementation-artifacts/   # 实现文档
│   │   ├── stories/                # 用户故事详情
│   │   └── README.md
│   ├── test-artifacts/             # 测试产物
│   └── brainstorming/              # 头脑风暴记录
│
├── .qwen/commands/                 # Qwen IDE 命令
├── .claude/                        # Claude 配置
└── docs/                           # 项目文档
```

---

## 系统架构

### 硬件架构

```
┌─────────────────────────────────────────────────────────────┐
│                      云端服务器 (MQTT/HTTP)                    │
└──────────────────────────────┬──────────────────────────────┘
                               │ WiFi/4G
┌──────────────────────────────┴──────────────────────────────┐
│                      主控制器 (网关) - ESP32-S3                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐           │
│  │   MCU核心    │  │   无线通信    │  │   控制输出    │           │
│  │  ESP32-S3   │  │ WiFi/4G/BLE │  │ 继电器×4    │           │
│  └─────────────┘  └─────────────┘  └─────────────┘           │
└──────────────────────────────┬──────────────────────────────┘
                               │ 2.4GHz 无线
              ┌────────────────┼────────────────┐
              ▼                ▼                ▼
        ┌──────────┐     ┌──────────┐     ┌──────────┐
        │ 传感器组1 │     │ 传感器组2 │     │ 传感器组3 │  ...
        │ (4路)    │     │ (4路)    │     │ (4路)    │
        └──────────┘     └──────────┘     └──────────┘
```

### 软件架构（前后端分离）

```
┌─────────────────────────────────────────────────────────────┐
│                      前端层 (Vite + React)                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │   监控仪表盘   │  │  设备管理页面  │  │  历史数据查询  │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
├─────────────────────────────────────────────────────────────┤
│                      后端服务层 (Next.js API)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │   REST API    │  │  MQTT Client  │  │  Data Service │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
├─────────────────────────────────────────────────────────────┤
│                      数据存储层                                │
│  ┌──────────────┐  ┌──────────────┐                          │
│  │    MySQL      │  │   InfluxDB    │                          │
│  │  (Prisma ORM) │  │  (时序数据)    │                          │
│  └──────────────┘  └──────────────┘                          │
├─────────────────────────────────────────────────────────────┤
│                      网关固件 (ESP32-S3)                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  控制逻辑任务  │  │  通信任务     │  │  数据缓存     │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
├─────────────────────────────────────────────────────────────┤
│                      传感器节点 (LoRa)                         │
│  ┌──────────────┐  ┌──────────────┐                          │
│  │  温度采集     │  │  LoRa无线    │                          │
│  │  (DS18B20)   │  │   传输       │                          │
│  └──────────────┘  └──────────────┘                          │
└─────────────────────────────────────────────────────────────┘

架构特点:
- 前端: Vite + React 18 + TypeScript (SPA), 端口 5173
- 后端: Next.js 14 + TypeScript (API Routes), 端口 3000
- 前后端分离部署，通过 REST API 通信
- 前端代理配置: /api → http://localhost:3000
```

---

## 技术栈

### 硬件
- **主控 MCU**: ESP32-S3 (双核 240MHz, WiFi + BLE)
- **传感器**: DS18B20 数字温度传感器 (±0.5°C 精度)
- **通信**: WiFi / 4G Cat.1 / ESP-NOW 2.4GHz
- **电源**: DC 12V/5A 主供电，18650 电池备份

### 嵌入式固件
- **框架**: ESP-IDF / Arduino Core
- **语言**: C / C++
- **协议**: MQTT over TLS, HTTP REST API
- **OTA**: 支持远程固件升级

### 后端
- **框架**: Next.js 14 (API Routes)
- **语言**: TypeScript
- **数据库**: MySQL 8.0 (配置数据) + InfluxDB 2.x (时序数据)
- **ORM**: Prisma
- **消息队列**: MQTT Client (连接到 Mosquitto/EMQX Broker)
- **容器**: Docker + Docker Compose

### 前端
- **框架**: Vite + React 18 + TypeScript
- **构建工具**: Vite (极速冷启动，HMR热更新)
- **状态管理**: Zustand
- **UI组件**: Radix UI + Tailwind CSS v3
- **HTTP客户端**: Axios
- **图标**: Lucide React
- **路由**: React Router v6
- **图表**: ECharts / Chart.js (温度曲线)

---

## 编码规范

### C/C++ (嵌入式)

```cpp
// 命名规范
#define MAX_SENSOR_COUNT    16      // 宏定义: 全大写+下划线
const int kDefaultInterval = 30;   // 常量: k前缀+驼峰

class SensorManager {               // 类名: 帕斯卡命名
public:
    bool init();                    // 方法: 小写驼峰
    float readTemperature(int sensor_id);
    
private:
    int sensor_count_;              // 成员变量: 小写驼峰+下划线后缀
    bool is_initialized_;
};

// 文件结构
// sensor_manager.h
#ifndef SENSOR_MANAGER_H_
#define SENSOR_MANAGER_H_
// ... 声明
#endif // SENSOR_MANAGER_H_

// sensor_manager.cpp
#include "sensor_manager.h"
// ... 实现
```

### Python (后端)

```python
# 命名规范
MAX_RETRY = 3                       # 常量: 全大写
sensor_count = 16                   # 变量: 小写下划线

def read_temperature(sensor_id: int) -> float:  # 函数: 小写下划线
    """读取指定传感器的温度值.
    
    Args:
        sensor_id: 传感器ID (0-15)
        
    Returns:
        温度值 (摄氏度)
        
    Raises:
        ValueError: 传感器ID无效
    """
    pass

class TemperatureService:           # 类: 帕斯卡命名
    def __init__(self):
        self._cache = {}            # 私有成员: 单下划线前缀
```

### 代码提交规范

```bash
# 格式: <type>: <description>
# 类型:
#   feat:     新功能
#   fix:      修复bug
#   docs:     文档更新
#   style:    代码格式调整
#   refactor: 重构
#   test:     测试相关
#   chore:    构建/工具更新

git commit -m "feat: 添加温度传感器DS18B20驱动"
git commit -m "fix: 修复MQTT重连时的内存泄漏"
git commit -m "docs: 更新API接口文档"
```

---

## 开发工作流程

### 1. 需求分析
- 使用 BMAD BMM 模块创建 PRD
- 参考: `_bmad-output/planning-artifacts/product-requirements-document.md`

### 2. 架构设计
- 硬件架构确认 (传感器布局、通信方案)
- 软件架构设计 (协议、数据流)
- 参考: `_bmad-output/planning-artifacts/architecture.md`

### 3. 任务拆分
- 按 Epic/Story 组织开发任务
- 16 个用户故事已定义在 `_bmad-output/implementation-artifacts/stories/`

### 4. 开发实现
- 硬件选型与采购
- 嵌入式固件开发
- 后端服务开发
- 前端界面开发

### 5. 测试验证
- 单元测试 (固件逻辑)
- 集成测试 (通信协议)
- 系统测试 (端到端)
- 现场测试 (实际环境)

---

## BMAD 快捷命令

### 常用 Agent

| 命令 | 功能 |
|------|------|
| `/bmad-agent-bmm-architect` | 架构师 Agent |
| `/bmad-agent-bmm-dev` | 开发 Agent |
| `/bmad-agent-bmm-qa` | QA Agent |
| `/bmad-agent-skill-dev` | Skill 开发 Agent |
| `/bmad-agent-skill-validator` | Skill 验证 Agent |
| `/bmad-bmm-quick-dev` | 快速开发模式 |

### Skills 模块命令

| 命令 | 功能 |
|------|------|
| `/bmad-skills-create-skill` | 创建新 Skill |
| `/bmad-skills-validate-skill` | 验证 Skill |
| `/bmad-skills-package-skill` | 打包 Skill |

### 常用工作流

| 命令 | 功能 |
|------|------|
| `/bmad-bmm-create-prd` | 创建产品需求文档 |
| `/bmad-bmm-create-architecture` | 创建架构设计 |
| `/bmad-bmm-create-story` | 创建用户故事 |
| `/bmad-bmm-dev-story` | 开发用户故事 |
| `/bmad-bmm-code-review` | 代码审查 |
| `/bmad-api-integration` | 前后端 API 联调 |

### 工具命令

| 命令 | 功能 |
|------|------|
| `/bmad-brainstorming` | 头脑风暴 |
| `/bmad-bmm-generate-project-context` | 生成项目上下文 |
| `/bmad-bmm-document-project` | 生成项目文档 |

---

## 重要文件引用

| 文件 | 说明 |
|------|------|
| `_bmad-output/planning-artifacts/product-requirements-document.md` | 产品需求文档 (PRD) |
| `_bmad-output/planning-artifacts/architecture.md` | 系统架构设计 |
| `_bmad-output/planning-artifacts/epics-and-stories.md` | Epics 和 Stories |
| `_bmad-output/planning-artifacts/project-context.md` | 项目上下文摘要 |
| `_bmad-output/implementation-artifacts/stories/*.md` | 用户故事详情 |
| `_bmad/_config/manifest.yaml` | BMAD 模块清单 |
| `_bmad/core/config.yaml` | BMAD 核心配置 |

---

## Skills (项目特定能力)

本项目包含以下自定义 Skills，用于增强 AI Agent 的能力：

### 🔧 chrome-devtools-mcp

**用途**: 使用 Chrome DevTools Protocol 调试前端 UI 问题

**位置**: `.agents/skills/chrome-devtools-mcp/`

**功能**:
- 连接 Chrome DevTools MCP 服务器
- 检查元素计算样式和盒模型
- 分析 CSS 冲突和布局问题
- 调试响应式设计问题

**快速使用**:
```bash
# 1. 启动 Chrome 远程调试
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
  --remote-debugging-port=9223 \
  --user-data-dir=/tmp/chrome-devtools

# 2. 调试特定元素
node .agents/skills/chrome-devtools-mcp/scripts/debug-element.js \
  http://localhost:5173 ".problematic-class"
```

**详细文档**: `.agents/skills/chrome-devtools-mcp/SKILL.md`

---

### 📸 puppeteer-screenshot

**用途**: 使用 Puppeteer 捕获和分析网页截图

**位置**: `.agents/skills/puppeteer-screenshot/`

**功能**:
- 全页面截图
- 自定义视口截图
- 暗黑模式截图
- 截图对比验证 UI 变更

**快速使用**:
```bash
# 基本截图
node .agents/skills/puppeteer-screenshot/scripts/puppeteer-screenshot.js \
  http://localhost:5173 ./docs/screenshot/current.png

# 代码中使用
const { captureScreenshot } = require(
  './.agents/skills/puppeteer-screenshot/scripts/puppeteer-screenshot.js'
);

await captureScreenshot({
  url: 'http://localhost:5173',
  outputPath: './docs/screenshot/analysis.png',
  viewport: { width: 1920, height: 1080 }
});
```

**详细文档**: `.agents/skills/puppeteer-screenshot/SKILL.md`

---

### Skills 协作工作流

前端 Bug 修复的标准流程：

```
1. 发现问题
   ↓
2. puppeteer-screenshot: 截图记录当前状态
   ↓
3. chrome-devtools-mcp: 使用 DevTools 分析根本原因
   ↓
4. 应用修复
   ↓
5. puppeteer-screenshot: 截图验证修复效果
   ↓
6. 对比 before/after 确认问题解决
```

---

## 前后端联调工作流

### 快速开始

```bash
# 方式 1: 通过架构师 Agent
/bmad-agent-bmm-architect
# 选择 [AI] API Integration

# 方式 2: 直接执行测试脚本
node scripts/api-integration-test.js
```

### 工作流步骤

1. **前置检查** - 确认服务状态和环境配置
2. **API 接口清单核对** - 对比前后端接口定义
3. **数据格式验证** - 验证请求/响应数据结构
4. **功能联调测试** - 逐个接口功能测试
5. **错误处理测试** - 测试各种错误场景
6. **性能基准测试** - 响应时间和并发测试
7. **联调报告生成** - 汇总测试结果

### 测试范围

- 认证接口 (登录/登出/用户信息)
- 设备管理 (CRUD/传感器分组)
- 历史数据 (查询/导出)
- 告警管理 (查询/确认/统计)
- 系统设置 (阈值/通知)
- 用户管理 (CRUD/权限)

### 输出产物

- `_bmad-output/api-integration-report-{timestamp}.json`
- 详细的测试通过/失败统计

---

## 沟通语言

- **Agent 沟通语言**: 中文
- **文档语言**: 中文
- **代码注释**: 中文
- **提交信息**: 中文

---

## 作者

- **用户**: JZ
- **创建日期**: 2026-02-25
- **版本**: v1.0.0
