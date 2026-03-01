# 无线温度检测控制系统 (IoT Home)

> 管道恒温控制系统，防止管道冻损

[![CI/CD Pipeline](https://github.com/your-org/iot-home/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/your-org/iot-home/actions/workflows/ci-cd.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 🎯 项目简介

物联网(IoT)嵌入式系统，用于监控和控制管道温度，防止低温冻损。

### 核心功能
- 🌡️ **多路温度监测**: 支持 4 组 × 4 路 = 16 路无线温度传感器
- ⚡ **智能控制**: 相对低温报警 + 绝对低温自动加热
- 📱 **远程管理**: Web 界面远程监控和控制
- 🔒 **安全可靠**: JWT 认证 + RBAC 权限控制

## 🏗️ 系统架构

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Web 前端   │────▶│   后端服务   │────▶│   MySQL    │
│  (React)    │     │  (Next.js)   │     │  (配置数据)  │
└─────────────┘     └─────────────┘     └─────────────┘
                           │
                           ▼
                    ┌─────────────┐
                    │   MQTT      │
                    │   Broker    │
                    └─────────────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
        ┌─────────┐  ┌─────────┐  ┌─────────┐
        │ InfluxDB│  │ 设备网关 │  │ 传感器  │
        │(时序数据)│  │ (ESP32) │  │(DS18B20)│
        └─────────┘  └─────────┘  └─────────┘
```

## 🚀 快速开始

### 使用 Docker 一键部署

```bash
# 1. 克隆项目
git clone https://github.com/your-org/iot-home.git
cd iot-home

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env 文件

# 3. 启动服务
docker-compose up -d

# 4. 访问系统
# Web: http://localhost
# API: http://localhost/api/v1
```

### 本地开发

```bash
# 启动数据库
docker-compose up -d mysql influxdb mosquitto

# 启动后端
cd backend && npm install && npm run dev

# 启动前端
cd web && npm install && npm run dev
```

详细文档请参考 [部署指南](./DEPLOYMENT.md) 和 [开发指南](./docs/DEVELOPMENT.md)。

## 📚 技术栈

### 后端
- **框架**: Next.js 14 + Node.js 20
- **数据库**: MySQL 8.0 + InfluxDB 2.7
- **ORM**: Prisma
- **消息队列**: MQTT (Mosquitto)
- **认证**: JWT + bcryptjs

### 前端
- **框架**: React 18 + Vite
- **样式**: Tailwind CSS
- **UI 组件**: Radix UI
- **状态管理**: Zustand
- **图表**: ECharts

### DevOps
- **容器化**: Docker + Docker Compose
- **CI/CD**: GitHub Actions
- **测试**: Jest + Playwright
- **监控**: 健康检查端点

## 📖 文档

| 文档 | 描述 |
|------|------|
| [部署指南](./DEPLOYMENT.md) | 生产环境部署说明 |
| [开发指南](./docs/DEVELOPMENT.md) | 本地开发指南 |
| [API 文档](./backend/API.md) | REST API 参考 |

## 🧪 测试

```bash
# 后端测试
cd backend && npm test

# E2E 测试
cd e2e && npm test

# API 测试 (Newman)
cd backend && npm run test:newman
```

## 📊 项目进度

| Epic | 状态 | 进度 |
|------|------|------|
| Epic 3: 后端服务 | ✅ 完成 | 100% |
| Epic 4: 前端应用 | ✅ 完成 | 95% |
| Epic 5: 系统集成 | ✅ 完成 | 100% |
| Epic 1: 硬件开发 | 🔴 未开始 | 0% |
| Epic 2: 嵌入式固件 | 🔴 未开始 | 0% |

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

[MIT License](./LICENSE)

---

**Made with ❤️ for IoT Temperature Monitoring**
