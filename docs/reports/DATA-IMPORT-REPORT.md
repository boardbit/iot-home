# Mock 数据导入报告

**时间**: 2026-02-28  
**来源**: 前端页面中的所有 Mock 数据  
**目标数据库**: MySQL 8.0 (iot-home)

---

## ✅ 导入完成摘要

| 数据表 | 导入前 | 导入后 | 新增 |
|-------|-------|-------|------|
| users | 1 | 6 | +5 |
| devices | 2 | 6 | +4 |
| sensor_configs | 16 | 64 | +48 |
| threshold_configs | 2 | 6 | +4 |
| alarms | 0 | 14 | +14 |
| operation_logs | 0 | 21 | +21 |

**总计**: 6 张表，92 条新记录

---

## 📊 详细数据

### 1. 用户数据 (Users)

| ID | 用户名 | 邮箱 | 角色 | 状态 | 最后登录 |
|---|-------|------|-----|------|---------|
| 1 | admin | admin@iot-home.com | ADMIN | ✅ 启用 | 10分钟前 |
| 3 | zhangsan | zhangsan@iot-home.com | ADMIN | ✅ 启用 | 2天前 |
| 4 | lisi | lisi@iot-home.com | OPERATOR | ✅ 启用 | 15分钟前 |
| 5 | wangwu | wangwu@iot-home.com | OPERATOR | ✅ 启用 | 30分钟前 |
| 6 | zhaoliu | zhaoliu@iot-home.com | VIEWER | ✅ 启用 | 1小时前 |
| 7 | sunqi | sunqi@iot-home.com | VIEWER | ❌ 禁用 | 从未 |

**数据来源**:
- `Login.jsx` - admin 用户
- `useSettings.js` - 用户列表 (管理员、操作员、维护人员)

---

### 2. 设备数据 (Devices)

| 设备ID | 名称 | 位置 | 状态 | 固件版本 |
|-------|------|------|------|---------|
| TH001 | 温度控制器 1 | 机房 A - 主控室 | 🟢 ONLINE | v1.2.3 |
| TH002 | 温度控制器 2 | 机房 B - 配电室 | 🔴 OFFLINE | v1.2.0 |
| TH003 | 温度传感器组 C | 机房 C - 空调机房 | 🔴 OFFLINE | v1.2.2 |
| TH004 | 温度传感器组 D | 机房 D - 备用机房 | 🟢 ONLINE | v1.2.3 |
| TH005 | 温度传感器组 E | 机房 E - 实验室 | 🟡 MAINTENANCE | v1.2.1 |
| TH006 | 温度传感器组 F | 机房 F - 仓库 | 🟠 ERROR | v1.2.0 |

**数据来源**:
- `AlertMarquee.jsx` - 传感器组 A/B/C/D
- `SensorSelector.jsx` - TH001/TH002/TH003/TH004
- `useRealtimeData.js` - 4组传感器数据生成器

---

### 3. 传感器配置 (Sensor Configs)

**总计**: 64 个传感器

| 设备 | 传感器数量 | 配置 |
|-----|----------|------|
| TH001 | 16 | 4组 × 4通道 (机房A机柜分布) |
| TH002 | 16 | 4组 × 4通道 (配电室设备) |
| TH003 | 16 | 4组 × 4通道 (空调机房) |
| TH004 | 16 | 4组 × 4通道 (备用机房) |

**详细分布**:

**TH001 - 机房A (主控室)**
- 传感器组 A: 机柜A1-A2 (进风/出风口)
- 传感器组 B: 机柜B1-B2 (进风/出风口)
- 传感器组 C: 空调回风/出风、机房角落
- 传感器组 D: 窗户/门附近、天花板、地板下

**TH002 - 机房B (配电室)**
- 传感器组 A: 配电柜1/2 (上/中/下)
- 传感器组 B: 变压器A/B、电容柜、UPS主机
- 传感器组 C: 电池组1-4
- 传感器组 D: 配电室东/西/南/北环境监测

**TH003 - 机房C (空调机房)**
- 传感器组 A: 空调1-2 (回风/送风)
- 传感器组 B: 冷通道/热通道 (东/西)
- 传感器组 C: 精密空调、温湿度传感器
- 传感器组 D: 室外机、冷凝器

**TH004 - 机房D (备用机房)**
- 传感器组 A: 备用机柜1-4
- 传感器组 B: 测试机柜1-4
- 传感器组 C: 开发机柜1-4
- 传感器组 D: 存储机柜、网络机柜

**数据来源**:
- `SensorSelector.jsx` - mockDevices 数据结构
- `useRealtimeData.js` - generateMockSensorData

---

### 4. 阈值配置 (Threshold Configs)

| 设备 | CH3报警 | CH4启动 | CH4停止 | CH5触发 | CH5时长 | CH6 |
|-----|--------|--------|--------|--------|--------|-----|
| TH001 | 25°C | 22°C | 60°C | 无 | 120s | ✅ |
| TH002 | 25°C | 22°C | 60°C | 35°C | 120s | ✅ |
| TH003 | 25°C | 22°C | 60°C | 45°C | 120s | ✅ |
| TH004 | 25°C | 22°C | 60°C | 55°C | 120s | ✅ |
| TH005 | 25°C | 22°C | 60°C | 无 | 120s | ❌ |
| TH006 | 25°C | 22°C | 60°C | 无 | 120s | ✅ |

**数据来源**:
- `useSettings.js` - defaultSettings.thresholds
- `ThresholdSettings.jsx` - 默认阈值

---

### 5. 告警记录 (Alarms)

**总计**: 14 条告警

| 状态 | 级别 | 数量 | 类型 |
|-----|------|-----|------|
| 未确认 | 严重 | 3 | 温度过低、设备离线、温度过高 |
| 已确认 | 警告 | 3 | 电量不足、温度过低、传感器故障 |
| 已解决 | 严重 | 3 | 温度过高、电池低、加热超时 |
| 已解决 | 警告 | 2 | 相对低温、电池低 |
| 未确认 | 严重 | 2 | 温度过低、设备离线 |
| 已确认 | 警告 | 1 | 传感器错误 |

**示例告警**:
- 🔴 TH001 温度过低: 16.2°C (阈值: 18°C) - 未确认
- 🔴 TH002 设备离线超过 5 分钟 - 未确认
- 🟡 TH001 电量不足: 15% (阈值: 20%) - 已确认
- 🟢 TH001 温度过高 - 已解决

**数据来源**:
- `useAlarms.js` - generateMockAlarms (80条随机生成)
- `AlertMarquee.jsx` - mockAlerts (跑马灯告警)

---

### 6. 操作日志 (Operation Logs)

**总计**: 21 条日志

**按用户统计**:

| 用户 | 操作次数 | 主要操作 |
|-----|---------|---------|
| admin (ID:1) | 11 | 登录、修改阈值、确认告警、导出数据、添加用户、重启设备 |
| lisi (ID:3) | 5 | 登录、确认告警、修改阈值、导出数据、重启设备 |
| wangwu (ID:4) | 4 | 登录、确认告警、更新设置、修改密码 |
| zhaoliu (ID:5) | 2 | 登录、导出数据 (只读权限) |
| zhangsan (ID:2) | 3 | 登录、重启设备、添加用户 |

**数据来源**:
- `Profile.jsx` - mockLogs (5条个人操作日志)
- `useSettings.js` - generateMockLogs (50条随机生成)

---

## 📁 数据文件

**SQL 文件**: `/backend/scripts/import-all-mock-data.sql`

**导入命令**:
```bash
docker exec -i mysql mysql -u root -proot iot-home < backend/scripts/import-all-mock-data.sql
```

---

## 🔧 数据来源汇总

| 源文件 | 数据类型 | 记录数 |
|-------|---------|-------|
| `Login.jsx` | 用户登录信息 | 1 |
| `useSettings.js` | 用户列表、操作日志、系统设置 | 20+ |
| `AlertMarquee.jsx` | 告警跑马灯数据 | 5 |
| `SensorSelector.jsx` | 设备/传感器结构 | 4设备×16传感器 |
| `useRealtimeData.js` | 实时数据生成器 | 4组传感器 |
| `useAlarms.js` | 告警数据生成器 | 14 |
| `Profile.jsx` | 个人操作日志 | 5 |
| `Dashboard.jsx` | 系统概览数据 | 4组 |
| `ThresholdSettings.jsx` | 阈值配置 | 6 |

---

## ✅ 验证命令

```bash
# 查看所有表数据量
docker exec mysql mysql -u root -proot iot-home -e "
  SELECT 'users' as table_name, COUNT(*) as count FROM users
  UNION SELECT 'devices', COUNT(*) FROM devices
  UNION SELECT 'sensor_configs', COUNT(*) FROM sensor_configs
  UNION SELECT 'threshold_configs', COUNT(*) FROM threshold_configs
  UNION SELECT 'alarms', COUNT(*) FROM alarms
  UNION SELECT 'operation_logs', COUNT(*) FROM operation_logs;
"

# Prisma Studio 可视化
npx prisma studio
```

---

## 🎯 下一步

1. **启动后端服务** - 使用真实数据库替代 Mock 数据
2. **测试 API** - 验证所有 CRUD 操作
3. **前端联调** - 移除 Mock，连接真实后端
