# 数据库部署和使用指南

## 概述

本项目使用两种数据库:

1. **PostgreSQL 15** - 关系型数据库，用于存储设备配置、用户信息、告警记录等关系型数据
2. **InfluxDB 2.7** - 时序数据库，用于存储温度传感器数据、控制事件等时序数据

## 快速开始

### 1. 启动数据库服务

```bash
# 进入后端目录
cd /private/innev/projects/iot-home/backend

# 启动数据库服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f postgres
docker-compose logs -f influxdb
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env.local` 并配置:

```bash
cp .env.example .env.local
```

编辑 `.env.local`:

```env
# Database
DB_PASSWORD=your_secure_password
DATABASE_URL="postgresql://iot_admin:your_secure_password@localhost:5432/iot_home"

# InfluxDB
INFLUX_PASSWORD=your_secure_influx_password
INFLUX_TOKEN=your_influx_admin_token_here
INFLUX_URL=http://localhost:8086
INFLUX_ORG=iot-home
INFLUX_BUCKET=temperature_data
```

### 3. 初始化数据库

```bash
# 生成 Prisma Client
npm run db:generate

# 执行数据库迁移
npm run db:migrate

# 填充种子数据
npm run db:seed
```

### 4. 验证数据库连接

```bash
# 测试 PostgreSQL
npx tsx scripts/test-postgres.ts

# 测试 InfluxDB
npx tsx scripts/test-influxdb.ts
```

## 数据库架构

### PostgreSQL 表结构

```
┌─────────────────┐
│     devices     │
├─────────────────┤
│ device_id (PK)  │
│ name            │
│ location        │
│ status          │
│ firmware_version│
│ created_at      │
│ last_seen       │
└────────┬────────┘
         │
    ┌────┴────┬─────────────┐
    │         │             │
┌───▼────┐ ┌──▼─────────┐ ┌─▼─────────┐
│sensor_ │ │ threshold_ │ │  alarms   │
│configs │ │  configs   │ └───────────┘
└────────┘ └────────────┘

┌─────────────────┐
│  operation_logs │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
┌───▼────┐ ┌──▼─────┐
│  users │ │ devices│
└────────┘ └────────┘
```

### InfluxDB Schema

**Bucket**: `temperature_data`

**Measurements**:
- `temperature_readings` - 温度传感器数据
- `control_events` - 控制事件数据
- `system_metrics` - 系统性能指标

## 常用命令

### Prisma 命令

```bash
# 生成 Prisma Client
npm run db:generate

# 创建并应用迁移
npm run db:migrate

# 直接推送 schema 到数据库 (开发用)
npm run db:push

# 填充种子数据
npm run db:seed

# 重置数据库 (删除所有数据)
npm run db:reset

# 打开 Prisma Studio (可视化数据库管理)
npm run db:studio
```

### Docker 命令

```bash
# 启动服务
docker-compose up -d

# 停止服务
docker-compose stop

# 删除容器和数据卷
docker-compose down -v

# 查看日志
docker-compose logs -f

# 重启服务
docker-compose restart
```

### PostgreSQL 命令

```bash
# 进入 PostgreSQL 容器
docker exec -it iot-home-postgres psql -U iot_admin -d iot_home

# 查看数据库列表
\l

# 查看表列表
\dt

# 查看表结构
\d devices

# 退出
\q
```

### InfluxDB 命令

```bash
# 进入 InfluxDB 容器
docker exec -it iot-home-influxdb influx

# 查询数据
influx query 'from(bucket: "temperature_data") |> range(start: -1h)'

# 查看 bucket 列表
influx bucket list

# 查看组织列表
influx org list
```

## 数据备份

### PostgreSQL 备份

```bash
# 备份数据库
docker exec iot-home-postgres pg_dump -U iot_admin iot_home > backup.sql

# 恢复数据库
docker exec -i iot-home-postgres psql -U iot_admin -d iot_home < backup.sql
```

### InfluxDB 备份

```bash
# 创建备份
docker exec iot-home-influxdb influx backup /tmp/backup

# 复制备份到主机
docker cp iot-home-influxdb:/tmp/backup ./influx-backup
```

## 故障排除

### PostgreSQL 连接失败

1. 检查容器是否运行: `docker ps`
2. 检查日志: `docker-compose logs postgres`
3. 检查端口是否占用: `lsof -i :5432`
4. 检查环境变量配置

### InfluxDB 连接失败

1. 检查容器是否运行: `docker ps`
2. 检查日志: `docker-compose logs influxdb`
3. 检查端口是否占用: `lsof -i :8086`
4. 检查 Token 是否正确

### Prisma 迁移失败

1. 检查数据库连接字符串
2. 重置数据库: `npm run db:reset`
3. 手动删除迁移文件后重新迁移

## 性能优化

### PostgreSQL

- 已为常用查询字段添加索引
- 定期执行 VACUUM ANALYZE
- 监控慢查询日志

### InfluxDB

- 使用 Tags 进行高效过滤
- 限制查询时间范围
- 使用聚合函数减少数据量
- 配置合理的保留策略

## 安全建议

1. 修改默认密码
2. 使用强密码策略
3. 限制数据库端口访问 (防火墙)
4. 定期备份数据
5. 启用 TLS/SSL (生产环境)
