# 数据库初始化报告

**时间**: 2026-02-28  
**数据库**: MySQL 8.0

---

## ✅ 初始化完成

### 1. 数据库迁移

```bash
npx prisma migrate dev --name init
```

**迁移文件**: `src/lib/db/migrations/20260228101111_init/`

### 2. 创建的表

| 表名 | 描述 | 记录数 |
|-----|------|-------|
| `users` | 用户表 | 1 |
| `devices` | 设备表 | 2 |
| `sensor_configs` | 传感器配置表 | 16 |
| `threshold_configs` | 阈值配置表 | 2 |
| `alarms` | 告警记录表 | 0 |
| `operation_logs` | 操作日志表 | 0 |
| `_prisma_migrations` | Prisma 迁移记录 | 1 |

### 3. 初始数据

#### 管理员用户
- **用户名**: admin
- **邮箱**: admin@iot-home.com
- **角色**: ADMIN
- **密码**: admin123 (bcrypt 哈希)

#### 测试设备
| 设备ID | 名称 | 位置 | 状态 | 固件版本 |
|-------|------|------|------|---------|
| TH001 | 温度控制器 1 | 机房 A | ONLINE | v1.2.3 |
| TH002 | 温度控制器 2 | 机房 B | OFFLINE | v1.2.0 |

#### 传感器配置
- **TH001**: 16个传感器 (4组 × 4通道)
  - 传感器组 A: 通道1-4
  - 传感器组 B: 通道1-4
  - 传感器组 C: 通道1-4
  - 传感器组 D: 通道1-4

#### 默认阈值配置
| 设备 | CH3报警 | CH4启动 | CH4停止 | CH5时长 | CH6启用 |
|-----|--------|--------|--------|--------|--------|
| TH001 | 25°C | 22°C | 60°C | 120s | ✅ |
| TH002 | 25°C | 22°C | 60°C | 120s | ✅ |

---

## 🔧 连接配置

### 环境变量 (.env)
```bash
DATABASE_URL="mysql://root:root@localhost:3306/iot-home"
```

### Prisma Studio
```bash
npx prisma studio
# 访问: http://localhost:5555
```

---

## 📋 验证命令

```bash
# 查看表结构
npx prisma db pull

# 查看迁移状态
npx prisma migrate status

# 数据库控制台
docker exec -it mysql mysql -u root -proot iot-home
```

