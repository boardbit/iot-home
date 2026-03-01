# 项目恢复指南 - 无线温度监控系统

> 快速恢复指南 - 每次新会话请先阅读此文件

## 📍 当前状态 (2026-02-27)

**已完成**: Story 4.7 系统设置 ✅
- 全局阈值设置（CH3/CH4/CH5/CH6 温度阈值）
- 通知设置（邮件/Webhook/短信，支持测试）
- 系统信息（版本/运行时间/数据库/资源使用）
- 操作日志（搜索/导出/分页）

**前端所有页面已完成**：仪表盘、设备管理、历史数据、告警管理、系统设置

**推荐下一步**: 后端 MQTT 服务 或 移动端 App

---

## 🚀 快速启动

### 启动后端服务
```bash
cd backend && npm run dev
# 服务运行在 http://localhost:3000
```

### 启动前端服务
```bash
cd web && npm run dev
# 服务运行在 http://localhost:5173
```

---

## 📁 项目结构

```
/private/innev/projects/iot-home/
├── web/                          # 前端 (Vite + React)
│   ├── src/
│   │   ├── pages/               # 页面组件 (全部完成 ✅)
│   │   │   ├── Dashboard.tsx    # 监控仪表盘
│   │   │   ├── Devices.tsx      # 设备列表
│   │   │   ├── DeviceDetail.tsx # 设备详情
│   │   │   ├── History.tsx      # 历史数据查询
│   │   │   ├── Alarms.tsx       # 告警管理
│   │   │   └── Settings.tsx     # 系统设置
│   │   ├── components/
│   │   │   ├── dashboard/       # 仪表盘组件
│   │   │   ├── devices/         # 设备组件
│   │   │   ├── history/         # 历史数据组件
│   │   │   ├── alarms/          # 告警组件
│   │   │   ├── settings/        # 设置组件 ✅
│   │   │   │   ├── ThresholdSettings.tsx
│   │   │   │   ├── NotificationSettings.tsx
│   │   │   │   ├── SystemInfo.tsx
│   │   │   │   └── OperationLogs.tsx
│   │   │   ├── layout/          # 布局组件
│   │   │   └── ui/              # 基础组件
│   │   ├── hooks/               # 自定义 Hooks
│   │   │   ├── useRealtimeData.ts
│   │   │   ├── useAlarms.ts
│   │   │   └── useSettings.ts   # 设置 Hook ✅
│   │   └── stores/              # 状态管理
│   └── package.json
│
├── backend/                      # 后端 (Next.js)
│   ├── src/
│   │   ├── app/api/            # API 路由 ✅
│   │   ├── lib/prisma.ts       # Prisma 客户端 ✅
│   │   └── __tests__/          # 测试 ✅
│   └── prisma/
│       └── schema.prisma       # 数据库模型 ✅
│
├── e2e/                         # E2E 测试
│   ├── BUG-FIX-WORKFLOW.md     # Bug 修复工作流 ✅
│   └── tests/
│
└── _bmad-output/               # 项目输出
    ├── PROJECT_STATE.md        # 详细状态 ✅
    ├── story-4.2-dashboard.png
    ├── story-4.4-history.png
    ├── story-4.5-alarms.png
    └── story-4.7-settings.png  # 系统设置截图 ✅
```

---

## 🛠️ 常用命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 构建生产版本 |
| `npm test` | 运行单元测试 |
| `npx playwright test` | 运行 E2E 测试 |

---

## 📊 技术栈

- **前端**: Vite + React 18 + TypeScript + Tailwind CSS v3 + Radix UI
- **图表**: ECharts
- **日期处理**: date-fns
- **数据导出**: xlsx
- **后端**: Next.js 14 + TypeScript + Prisma + MySQL
- **测试**: Jest + Playwright + Supertest

---

## ✅ 已完成页面功能

| 页面 | 功能 |
|------|------|
| **Dashboard** | 实时温度监控、4组传感器卡片、24小时趋势图、控制状态面板 |
| **Devices** | 设备列表、添加/编辑/删除设备、状态显示 |
| **DeviceDetail** | 设备信息、阈值设置、传感器配置 |
| **History** | 时间范围筛选、传感器多选、温度趋势图、统计分析、CSV/Excel/JSON导出 |
| **Alarms** | 告警统计、多维度筛选、告警列表、批量确认、详情对话框 |
| **Settings** | 全局阈值设置、通知设置(邮件/Webhook/短信)、系统信息、操作日志 |

---

## 🎯 待办事项

查看详细状态: `cat _bmad-output/PROJECT_STATE.md`

推荐下一步:
1. **后端开发**: Story 3.4 MQTT 通信服务
2. **后端开发**: Story 3.5 告警服务
3. **移动端**: Story 4.6 移动端App (Flutter/React Native)

---

## 📝 最近变更

- 2026-02-27: 完成 Story 4.7 系统设置
- 2026-02-27: 完成 Story 4.5 告警管理
- 2026-02-27: 完成 Story 4.4 历史数据查询
- 2026-02-27: 完成 Story 4.2 监控仪表盘
- 2026-02-26: 完成 Story 4.3 设备管理 UI

---

**作者**: JZ  
**项目代号**: iot-home  
**前端状态**: ✅ 所有页面完成
