# Story 4.7: 系统设置页面

Status: completed

---

## Story

**作为** 系统管理员  
**我希望** 在 Web 界面配置系统全局参数  
**以便** 统一管理阈值、通知和查看系统状态

---

## Acceptance Criteria

基于 Epic 4 Story 4.7 的验收标准:

1. **全局阈值设置**
   - [x] 配置 CH3 相对低温报警阈值
   - [x] 配置 CH4 水泵启动/停止温度
   - [x] 配置 CH5 滑油泵三级触发温度
   - [x] 配置 CH6 充电允许温度
   - [x] 表单验证（温度范围、逻辑关系）

2. **通知设置**
   - [x] 邮件通知配置（SMTP 服务器、收件人）
   - [x] Webhook 配置（URL、Secret）
   - [x] 短信通知配置（服务商、手机号）
   - [x] 支持测试发送功能
   - [x] 启用/禁用开关

3. **系统信息展示**
   - [x] 显示系统版本和构建时间
   - [x] 显示运行时间
   - [x] 显示数据库连接状态
   - [x] 显示内存和 CPU 使用率

4. **操作日志**
   - [x] 显示用户操作记录
   - [x] 支持搜索和筛选
   - [x] 支持导出 CSV
   - [x] 分页显示

5. **设置持久化**
   - [x] 设置保存到 localStorage
   - [x] 页面刷新后设置不丢失
   - [x] 保存时显示成功提示

---

## Tasks / Subtasks

### Task 1: 创建 useSettings Hook
- [x] 定义 SystemSettings 类型
- [x] 实现设置持久化（localStorage）
- [x] 实现操作日志记录
- [x] 实现系统信息获取

### Task 2: 阈值设置组件
- [x] ThresholdSettings.tsx
- [x] CH3/CH4/CH5/CH6 分组展示
- [x] 表单验证逻辑
- [x] 保存/重置功能

### Task 3: 通知设置组件
- [x] NotificationSettings.tsx
- [x] 邮件/Webhook/短信 Tab 切换
- [x] 测试发送功能
- [x] 收件人/手机号动态增删

### Task 4: 系统信息组件
- [x] SystemInfo.tsx
- [x] 版本/运行时间展示
- [x] 数据库状态卡片
- [x] 资源使用进度条

### Task 5: 操作日志组件
- [x] OperationLogs.tsx
- [x] 搜索和筛选
- [x] CSV 导出
- [x] 分页

### Task 6: 整合设置页面
- [x] Settings.tsx 主页面
- [x] Tab 切换导航
- [x] 快捷操作卡片
- [x] 数据备份/恢复默认功能（占位）

---

## Dev Notes

### 前置 Story 依赖

**Story 4.1: Web前端框架搭建**
- ✅ Vite + React + TypeScript
- ✅ Tailwind CSS + Radix UI
- ✅ 组件库完整

**Story 4.3: 设备配置页面**
- ✅ 阈值配置 UI 参考
- ✅ 表单验证模式

**Story 4.5: 告警管理页面**
- ✅ 通知相关 UI 参考
- ✅ 统计卡片模式

### 组件清单

```
web/src/components/settings/
├── ThresholdSettings.tsx      # 全局阈值设置
├── NotificationSettings.tsx   # 通知设置
├── SystemInfo.tsx             # 系统信息
└── OperationLogs.tsx          # 操作日志

web/src/hooks/
└── useSettings.ts             # 设置 Hook
```

### 数据结构

```typescript
interface SystemSettings {
  thresholds: {
    ch3Alarm: number;
    ch4Start: number;
    ch4Stop: number;
    ch5Trigger1: number;
    ch5Trigger2: number;
    ch5Trigger3: number;
    ch6Enable: number;
  };
  notifications: {
    email: { enabled, smtpServer, recipients... };
    webhook: { enabled, url, secret };
    sms: { enabled, provider, phoneNumbers... };
  };
  system: {
    dataRetentionDays: number;
    alarmCheckInterval: number;
    temperatureUnit: 'celsius' | 'fahrenheit';
    language: 'zh-CN' | 'en-US';
    timezone: string;
  };
}
```

---

## References

- **[Source: _bmad-output/planning-artifacts/epics-and-stories.md#Epic-4]**
- **Related Stories:**
  - Story 4.3: 设备配置页面（阈值配置 UI 参考）
  - Story 4.5: 告警管理页面（通知配置 UI 参考）

---

**Story 状态:** completed

**创建时间:** 2026-02-27

**完成时间:** 2026-02-27

**实际工时:** 16小时
