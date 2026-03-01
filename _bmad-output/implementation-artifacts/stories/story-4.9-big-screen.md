# Story 4.9: 数据大屏首页（Big Screen Dashboard）

Status: ready-for-dev

---

## 基本信息

| 属性 | 值 |
|------|-----|
| Story ID | 4.9 |
| 所属Epic | Epic 4: 前端应用开发 |
| 优先级 | P1 |
| 预估工时 | 24小时 |
| 状态 | ready-for-dev |

---

## 用户故事

**作为** 访客/系统管理员  
**我希望** 通过一个科技感的数据大屏首页查看系统概览  
**以便** 快速了解整体监控状态，并能便捷登录管理系统

---

## 验收标准

### 1. 首页布局
- [ ] 作为系统入口首页（Landing Page）
- [ ] 右上角显示"管理登录"按钮
- [ ] 点击登录按钮弹出登录对话框
- [ ] 登录成功后跳转到 Dashboard 管理界面
- [ ] 未登录状态下可查看公开的大屏数据

### 2. 科技感视觉设计
- [ ] 深色主题背景（深蓝/黑色渐变）
- [ ] 霓虹蓝/青色作为主色调
- [ ] 数据卡片带发光边框效果
- [ ] 动态粒子背景或科技感网格
- [ ] 数字字体使用等宽科技感字体

### 3. 多维度监控图表
- [ ] **顶部区域**：系统总览统计
  - 在线设备总数 / 总设备数
  - 当前告警数量（严重/警告/提示分级）
  - 系统运行时长
  - 今日最高/最低/平均温度
- [ ] **顶部告警栏**：滚动告警信息
  - 最新告警跑马灯显示
  - 告警时间、设备、类型
  - 位于导航栏下方、统计卡片上方
- [ ] **左侧区域**：传感器组状态
  - 4组传感器温度仪表盘（Gauge Chart）
  - 各组在线状态指示
- [ ] **中间区域**：实时温度趋势
  - 大尺寸实时温度折线图
  - 最近1小时数据滚动显示
  - 自动刷新（3秒间隔）
- [ ] **右侧区域**：设备状态分布
  - 设备状态饼图（在线/离线/告警）
  - 告警类型分布柱状图

### 4. 全屏自适应适配
- [ ] **铺满全屏**：页面高度100vh，宽度100vw，无滚动条
- [ ] **自适应缩放**：基于1920×1080基准分辨率，使用rem/vw单位自适应
- [ ] **多分辨率支持**：
  - 1920×1080 (16:9) - 标准大屏
  - 2560×1440 (16:9) - 高分屏
  - 3840×2160 (16:9) - 4K屏
  - 1024×768 (4:3) - 平板横屏（最小支持）
- [ ] **比例保持**：使用CSS `aspect-ratio` 或JS动态计算保持16:9布局
- [ ] **隐藏滚动条**：`overflow: hidden`，禁止页面滚动
- [ ] **浏览器全屏API**：支持按F11或点击按钮进入全屏模式

### 5. 性能要求
- [ ] 首屏加载时间 < 3秒
- [ ] 图表动画流畅（60fps）
- [ ] 支持长时间运行不卡顿

---

## 技术方案

### 视觉风格参考（全屏铺满）

```
┌──────────────────────────────────────────────────────────────────────────┐
│🔷 无线温度监控系统                   [ 全屏 ▣ ] [ 管理登录 🔐 ]            │  ← 60px 导航栏
├──────────────────────────────────────────────────────────────────────────┤
│⚠️ [跑马灯] 最新告警: 传感器组A-通道1 温度过低 16.2°C 🔴 >               │  ← 50px 告警栏
├──────────────────────────────────────────────────────────────────────────┤
│┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
││   16/16     │ │      3      │ │     72h     │ │    24.5°C    │        │  ← 150px
││   🟢在线    │ │   🔴严重    │ │    ⏱️      │ │    🌡️      │        │    统计卡片
│└─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘        │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│   ╭─────╮      ╱╲         ╱╲         ╱╲           ┌──────────────┐    │
│  ╱ 24°C ╲     ╱  ╲       ╱  ╲       ╱  ╲          │    ◠◠◠       │    │
│ │   A    │    ╱    ╲     ╱    ╲     ╱    ╲         │   / 🟢75%\   │    │
│  ╲      ╱     ╱      ╲   ╱      ╲   ╱      ╲        │  │ 🔴15%  │   │    │
│   ╰─────╯    ╱        ╲ ╱        ╲ ╱        ╲       │  │ ⚫10%  │   │    │
│              ╱          ╳          ╳          ╲      └──────────────┘    │
│   ╭─────╮   ╱          ╱ ╲        ╱ ╲          ╲     ┌──────────────┐    │
│  ╱ 26°C ╲  ╱          ╱   ╲      ╱   ╲          ╲    │   ▓▓▓▓▓     │    │
│ │   B    │ ╱          ╱     ╲    ╱     ╲          ╲   │   ▓▓░░░     │    │
│  ╲      ╱  ╱          ╱       ╲  ╱       ╲          ╲  └──────────────┘    │
│   ╰─────╯   ╱          ╱         ╲╱         ╲          ╲                 │
│                                                                          │
│  ← 传感器A/B   ← 实时温度趋势图(主区域)   →    设备分布饼图/告警分布  →  │
│                                                                          │
│  (左侧20%)      (中间50%)                    (右侧30%)                 │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
 ↑                                                                          ↑
 0,0                                                                    1920,1080

【布局说明】
- 100vw × 100vh 铺满全屏，无滚动条
- 基准分辨率 1920×1080，使用 transform scale 自适应缩放
- 导航栏 60px / 告警栏 50px / 统计卡片 150px / 图表区自适应填充
- 使用 CSS Grid: 20% | 50% | 30% 三列布局
```

### 技术栈

| 技术 | 用途 |
|------|------|
| React + TypeScript | 基础框架 |
| Tailwind CSS | 样式 |
| **ECharts GL** | 3D/炫酷图表效果 |
| **CSS Animation** | 发光边框、脉冲效果 |
| lucide-react | 图标 |
| Radix UI | Dialog（登录弹窗）|

### 全屏自适应方案

#### 方案1：Viewport单位 + Flex布局（推荐）

```css
/* BigScreen.css */
.big-screen {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: linear-gradient(135deg, #0a0e27 0%, #1a1f3a 100%);
  display: flex;
  flex-direction: column;
}

/* 使用vw/vh作为基准单位 */
:root {
  --base-width: 1920;
  --base-height: 1080;
}

/* 像素转vw的辅助函数 */
@function px2vw($px) {
  @return ($px / var(--base-width)) * 100vw;
}

.card {
  padding: px2vw(20);
  font-size: px2vw(16);
  border-radius: px2vw(8);
}
```

#### 方案2：CSS Transform Scale 缩放

```typescript
// useAutoScale.ts
import { useEffect, useState } from 'react';

export function useAutoScale() {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const calcScale = () => {
      const baseWidth = 1920;
      const baseHeight = 1080;
      const windowWidth = window.innerWidth;
      const windowHeight = window.innerHeight;
      
      // 按比例缩放，保持16:9
      const scaleX = windowWidth / baseWidth;
      const scaleY = windowHeight / baseHeight;
      
      // 取较小值确保完全显示
      const newScale = Math.min(scaleX, scaleY);
      setScale(newScale);
    };

    calcScale();
    window.addEventListener('resize', calcScale);
    return () => window.removeEventListener('resize', calcScale);
  }, []);

  return scale;
}

// BigScreen.tsx
function BigScreen() {
  const scale = useAutoScale();
  
  return (
    <div className="screen-wrapper" style={{ 
      width: '100vw', 
      height: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden'
    }}>
      <div className="screen-content" style={{
        width: 1920,
        height: 1080,
        transform: `scale(${scale})`,
        transformOrigin: 'center center'
      }}>
        {/* 内容区域 */}
      </div>
    </div>
  );
}
```

#### 方案3：CSS Grid 自适应布局

```css
.big-screen {
  width: 100vw;
  height: 100vh;
  display: grid;
  grid-template-rows: 60px 50px 150px 1fr; /* 导航、跑马灯、统计、图表 */
  grid-template-columns: 1fr 2.5fr 1fr;
  grid-template-areas:
    "header header header"
    "alert alert alert"
    "stats stats stats"
    "left center right";
  gap: 1vh;
  padding: 1vh 1vw;
  overflow: hidden;
}

.header { grid-area: header; }
.alert-marquee { grid-area: alert; }
.system-stats { 
  grid-area: stats; 
  display: flex;
  justify-content: space-around;
  align-items: center;
}
.sensor-gauges { grid-area: left; }
.trend-chart { grid-area: center; }
.device-distribution { grid-area: right; }
```

#### 全屏API支持

```typescript
// useFullscreen.ts
export function useFullscreen() {
  const enterFullscreen = async () => {
    const element = document.documentElement;
    if (element.requestFullscreen) {
      await element.requestFullscreen();
    }
  };

  const exitFullscreen = async () => {
    if (document.exitFullscreen) {
      await document.exitFullscreen();
    }
  };

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      await exitFullscreen();
    } else {
      await enterFullscreen();
    }
  };

  return { enterFullscreen, exitFullscreen, toggleFullscreen };
}
```

### 配色方案

| 元素 | 颜色 | 色值 |
|------|------|------|
| 背景色 | 深蓝黑渐变 | `from-slate-900 via-blue-950 to-black` |
| 主色调 | 霓虹蓝 | `#00f0ff` / `cyan-400` |
| 辅助色 | 科技紫 | `#8b5cf6` / `violet-500` |
| 告警色 | 霓虹红 | `#ff0055` / `rose-500` |
| 成功色 | 霓虹绿 | `#00ff88` / `emerald-400` |
| 文字色 | 白色/浅灰 | `white` / `slate-300` |

### 特效实现

1. **发光边框**
```css
.neon-card {
  border: 1px solid rgba(0, 240, 255, 0.3);
  box-shadow: 
    0 0 10px rgba(0, 240, 255, 0.2),
    inset 0 0 20px rgba(0, 240, 255, 0.05);
  animation: pulse 2s ease-in-out infinite;
}
```

2. **粒子背景**
- 使用 `particles.js` 或 CSS 实现
- 连接点线形成网格效果
- 鼠标移动产生涟漪

3. **数字滚动动画**
- 数字变化时滚动效果
- 使用 `requestAnimationFrame` 实现平滑过渡

---

## 组件清单

```
web/src/pages/
├── BigScreen.tsx              # 数据大屏首页（Landing Page）
└── LoginDialog.tsx            # 登录弹窗

web/src/components/bigscreen/
├── SystemOverview.tsx         # 顶部系统总览统计
├── AlertMarquee.tsx           # 顶部告警跑马灯
├── SensorGaugePanel.tsx       # 左侧传感器仪表盘
├── RealtimeTrendChart.tsx     # 中间实时趋势图（大尺寸）
├── DeviceDistribution.tsx     # 右侧设备分布
├── NeonCard.tsx               # 发光边框卡片容器
├── DigitalNumber.tsx          # 科技感数字显示
├── ParticleBackground.tsx     # 粒子背景效果
└── FullscreenButton.tsx       # 全屏切换按钮

web/src/hooks/
├── useBigScreenData.ts        # 大屏数据 Hook（模拟/真实API）
├── useAutoScale.ts            # 自适应缩放 Hook
└── useFullscreen.ts           # 全屏控制 Hook
```

---

## 路由设计

```typescript
// App.tsx 路由配置
const routes = [
  { path: '/', element: <BigScreen /> },           // ← 新首页：数据大屏
  { path: '/dashboard', element: <Dashboard /> },   // ← 管理后台（登录后）
  { path: '/login', element: <LoginPage /> },       // 登录页（备选）
  // ... 其他路由
];
```

---

## 交互流程

```
用户访问 /
    │
    ▼
┌─────────────────────┐
│   显示数据大屏      │
│   (公开访问)        │
│   100vw × 100vh     │
│   [全屏 ▣] [登录]   │
└─────────────────────┘        │
                               ▼
                        ┌─────────────┐
                        │ 全屏模式    │
                        │ (可选)      │
                        └─────────────┘
                               │
              点击登录 ────────┘
                               ▼
                        ┌─────────────┐
                        │ 登录弹窗    │
                        │ 用户名/密码 │
                        └─────────────┘
                               │
              登录成功 ─────────┘
                               ▼
                        ┌─────────────┐
                        │ Dashboard   │
                        │ 管理后台    │
                        └─────────────┘
```

---

## 依赖关系

**前置依赖**：
- ✅ Story 4.1: Web前端框架搭建（基础组件）
- ✅ Story 4.2: 监控仪表盘（复用数据Hook）
- ⏳ Story 3.7: 用户认证与权限（登录接口）

**不依赖**：
- 可独立开发，先用模拟数据展示效果

---

## 任务拆分

| 子任务 | 工时 | 优先级 |
|--------|------|--------|
| BigScreen 页面框架（全屏布局） | 4h | P0 |
| useAutoScale 自适应缩放 Hook | 2h | P0 |
| 粒子背景/科技感CSS | 4h | P0 |
| 系统总览统计组件 | 3h | P0 |
| 顶部告警跑马灯组件 | 2h | P1 |
| 传感器仪表盘组件 | 4h | P1 |
| 实时趋势图（大尺寸）| 4h | P0 |
| 设备分布图表 | 3h | P1 |
| 全屏按钮/全屏API集成 | 2h | P1 |
| 登录弹窗集成 | 3h | P0 |
| 响应式适配（多分辨率测试）| 3h | P2 |

---

## 备注

- 该页面作为**营销展示+公开监控**用途，无需登录即可查看
- 登录后进入功能更丰富的 Dashboard 管理后台
- 可参考阿里云DataV、腾讯云图等大屏设计
- 动画效果需考虑性能，避免低端设备卡顿
- **关键**：确保在各种分辨率下都能**铺满全屏，无滚动条**

---

**Story 状态:** ready-for-dev

**创建时间:** 2026-02-28

**预估工时:** 30小时（含全屏适配）
