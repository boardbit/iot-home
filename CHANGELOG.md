# 变更日志 (Changelog)

所有项目的显著变更都将记录在此文件中。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)，
版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

---

## [Unreleased]

### 计划中
- 温度数据服务 (Story 3.4)
- MQTT 消息处理 (Story 3.5)
- 监控仪表盘实时数据 (Story 4.2)
- 告警管理页面 (Story 4.5)

---

## [1.0.1] - 2026-02-27

### 添加
- **测试框架**
  - Playwright E2E 测试框架配置
  - 设备管理 API 集成测试 (25+ 测试用例)
  - 仪表盘和设备管理页面 E2E 测试
  - Bug 修复标准流程文档 (`e2e/BUG-FIX-WORKFLOW.md`)
  - 一键测试脚本 (`scripts/run-tests.sh`)

- **Skills 工具**
  - `chrome-devtools-mcp` - Chrome DevTools 调试 Skill
  - `puppeteer-screenshot` - 截图分析 Skill

### 修复
- **文档更新**
  - 修复 `RESUME.md` 中过时的完成状态
  - 更新 `AGENTS.md` 中的技术栈信息 (PostgreSQL → MySQL)
  - 更新 `PROJECT_STATE.md` 的 Stories 完成统计
  - 合并 UI 风格指南到 UX 设计规范

---

## [1.0.0] - 2026-02-27

### 添加
- **Story 3.1 - 后端框架搭建**
  - Next.js 14 + TypeScript 项目初始化
  - Winston 日志系统
  - 自定义错误类和统一响应格式
  - 健康检查 API 和 Swagger UI
  - Jest 测试环境配置

- **Story 3.2 - 数据库设计与实现**
  - MySQL 8.0 + InfluxDB 2.7 Docker 配置
  - Prisma Schema (7个表 + 枚举)
  - InfluxDB Schema (3个 Measurements)
  - 种子数据脚本

- **Story 3.3 - 设备管理服务**
  - 设备 CRUD API (注册/查询/更新/删除)
  - 传感器配置管理 (16路自动生成)
  - 阈值配置管理 (CH3/CH4/CH5/CH6)
  - MQTT 配置下发
  - Zod 参数验证
  - API 文档 (`backend/docs/device-api.md`)

- **Story 4.1 - Web前端框架搭建**
  - Vite + React 18 + TypeScript
  - Tailwind CSS v3 + Radix UI
  - Zustand 状态管理
  - React Router v6
  - Axios HTTP 客户端
  - Lucide React 图标

- **Story 4.3 - 设备管理 UI**
  - 设备列表页面 (搜索/筛选/统计)
  - 设备详情页面 (3个 Tab)
  - 阈值配置组件 (带验证)
  - 传感器配置表格
  - 与后端 API 集成

- **文档**
  - 产品需求文档 (PRD)
  - 系统架构设计
  - UX/UI 设计规范
  - 数据库使用指南
  - 项目快速恢复指南 (RESUME.md)
  - Agent 指导文档 (AGENTS.md)

---

## 版本说明

### 版本号规则
- **主版本号 (X.y.z)**: 不兼容的 API 修改
- **次版本号 (x.Y.z)**: 向下兼容的功能新增
- **修订号 (x.y.Z)**: 向下兼容的问题修复

### 分类标签
- **添加 (Added)**: 新功能
- **修复 (Fixed)**: 问题修复
- **变更 (Changed)**: 现有功能的变更
- **弃用 (Deprecated)**: 即将移除的功能
- **移除 (Removed)**: 移除的功能
- **安全 (Security)**: 安全相关的修复

---

**维护者**: Paige (Technical Writer)  
**最后更新**: 2026-02-27
