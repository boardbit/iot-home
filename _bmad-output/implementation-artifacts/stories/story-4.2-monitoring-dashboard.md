# Story 4.2: 监控仪表盘

Status: completed

---

## 基本信息

| 属性 | 值 |
|------|-----|
| Story ID | 4.2 |
| 所属Epic | Epic 4: 前端应用开发 |
| 优先级 | P1 |
| 预估工时 | 32小时 |
| 实际工时 | 32小时 |
| 状态 | completed |

---

## 用户故事

**作为** 系统管理员  
**我希望** 在Web界面查看实时温度监控  
**以便** 随时了解管道温度状态

---

## 验收标准

- [x] 显示所有传感器组的温度卡片
- [x] 实时数据自动刷新（5秒间隔）
- [x] 温度异常时显示红色警告
- [x] 显示加热器和泵的运行状态（含加热器功率）
- [x] 显示24小时温度趋势图
- [x] 显示系统概览（在线设备、告警数）

---

## 技术方案

### 实际技术栈（已调整）

| 技术 | 说明 |
|------|------|
| Vite + React 18 | 构建工具 + 框架 |
| TypeScript | 类型安全 |
| Tailwind CSS | 样式 |
| Radix UI | 组件库 |
| ECharts | 图表 |
| lucide-react | 图标 |

### 页面布局

```
Dashboard
├── Header (标题 + 刷新按钮 + 上次更新时间)
├── 统计卡片网格 (4列)
│   ├── 平均温度
│   ├── 水泵状态 (CH4)
│   ├── 滑油泵状态 (CH5)
│   └── 加热器状态 (功率 + 运行时间)
├── 控制状态面板
│   ├── CH3 警示灯
│   ├── CH4 水泵
│   ├── CH5 滑油泵
│   └── 加热器
│   └── 控制按钮 (紧急停止/强制加热/自动模式)
├── 24小时温度趋势图 (ECharts)
├── 传感器组卡片网格 (4列 × 4路)
└── 系统状态摘要 (在线/告警/刷新频率)
```

---

## 代码实现

### 核心组件

| 组件 | 文件 | 功能 |
|------|------|------|
| Dashboard | `pages/Dashboard.tsx` | 主页面 |
| SensorGroupCard | `components/dashboard/SensorGroupCard.tsx` | 传感器组卡片 |
| ControlStatusPanel | `components/dashboard/ControlStatusPanel.tsx` | 控制状态面板 |
| TemperatureChart | `components/dashboard/TemperatureChart.tsx` | 温度趋势图 |
| useRealtimeData | `hooks/useRealtimeData.ts` | 实时数据 Hook |

### 数据结构

```typescript
// 传感器数据
interface SensorData {
  id: string;
  groupId: number;
  sensorId: number;
  name: string;
  temperature: number;
  battery: number;
  signal: number;
  status: 'normal' | 'warning' | 'alarm' | 'offline';
  lastUpdate: Date;
}

// 传感器组
interface SensorGroup {
  id: number;
  name: string;
  status: 'online' | 'offline' | 'alarm';
  sensors: SensorData[];
  averageTemp: number;
  minTemp: number;
  maxTemp: number;
}

// 控制状态（已补充加热器）
interface ControlStatus {
  ch3Alarm: boolean;          // CH3 相对低温报警
  ch4Pump: boolean;           // CH4 水泵运行状态
  ch4RunningTime: number;     // CH4 运行时间(秒)
  ch5Pump: boolean;           // CH5 滑油泵运行状态
  ch5RemainingTime: number;   // CH5 剩余运行时间(秒)
  ch6Charging: boolean;       // CH6 充电允许状态
  heaterOn: boolean;          // 加热器开关状态
  heaterRunningTime: number;  // 加热器运行时间(秒)
  heaterPower: number;        // 加热功率百分比(0-100)
}

// 系统概览
interface SystemOverview {
  onlineDevices: number;
  totalDevices: number;
  activeAlarms: number;
  averageTemp: number;
}
```

---

## 任务拆分

| 子任务 | 状态 | 工时 |
|--------|------|------|
| 创建 useRealtimeData Hook | ✅ | 4h |
| 开发 SensorGroupCard 组件 | ✅ | 6h |
| 开发 ControlStatusPanel 组件 | ✅ | 6h |
| 开发 TemperatureChart 组件 | ✅ | 6h |
| Dashboard 页面整合 | ✅ | 6h |
| 补充加热器状态显示 | ✅ | 4h |

---

## 依赖关系

**前置依赖**：
- ✅ Story 4.1: Web前端框架搭建
- ✅ Story 3.4: 温度数据服务 (模拟数据)

**后续依赖**：
- Story 4.3: 设备配置页面
- Story 4.5: 告警管理页面
- Story 5.1: 系统集成

---

## 修复记录

### 2026-02-27: 补充加热器状态显示

**问题**：Story 4.2 验收标准"显示加热器和泵的运行状态"中缺少加热器状态

**修复内容**：
1. ControlStatus 类型添加 heaterOn、heaterRunningTime、heaterPower 字段
2. Dashboard 统计卡片添加加热器状态卡片（替换充电状态）
3. ControlStatusPanel 添加加热器状态显示（替换 CH6 充电）
4. 模拟数据生成器添加加热器数据（40%概率加热中，50-100%功率）

---

## 变更记录

| 版本 | 日期 | 变更内容 | 作者 |
|------|------|----------|------|
| v1.0.0 | 2026-02-25 | 初始版本 | JZ |
| v1.1.0 | 2026-02-27 | 补充加热器状态显示 | Amelia |
| v1.2.0 | 2026-02-28 | 合并重复文档文件 | PM |

---

## References

- **[Source: _bmad-output/planning-artifacts/epics-and-stories.md#Story-4.2]**
- **Screenshot**: `_bmad-output/story-4.2-dashboard-fixed.png`
- **Depends on:** Story 4.1 Web前端框架搭建
- **Related:** Story 4.3 设备配置页面（阈值配置）
