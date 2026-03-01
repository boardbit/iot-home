# Story 5.4: 部署上线

Status: ready-for-dev

---

## Story

**作为** 运维工程师  
**我希望** 完成系统部署上线  
**以便** 正式投入使用

---

## Acceptance Criteria

基于 Epic 5 Story 5.4 的验收标准:

1. **Docker 部署脚本**
   - [ ] 创建 docker-compose.yml（完整服务栈）
   - [ ] 配置服务依赖和启动顺序
   - [ ] 配置数据持久化卷
   - [ ] 配置网络隔离
   - [ ] 配置健康检查

2. **部署文档**
   - [ ] 环境要求说明
   - [ ] 安装步骤文档
   - [ ] 配置参数说明
   - [ ] 故障排查指南
   - [ ] 升级/回滚流程

3. **用户操作手册**
   - [ ] 系统功能介绍
   - [ ] 日常操作流程
   - [ ] 告警处理指南
   - [ ] 常见问题 FAQ

4. **系统维护手册**
   - [ ] 监控指标说明
   - [ ] 日志查看方法
   - [ ] 备份恢复流程
   - [ ] 性能调优建议

5. **培训材料**
   - [ ] 管理员培训 PPT
   - [ ] 操作员培训 PPT
   - [ ] 操作视频教程
   - [ ] 快速参考卡片

---

## Tasks / Subtasks

### Task 1: Docker Compose 配置

- [ ] 创建生产环境 docker-compose.yml
  ```yaml
  version: '3.8'

  services:
    # PostgreSQL 数据库
    postgres:
      image: postgres:15-alpine
      container_name: iot-home-postgres
      restart: unless-stopped
      environment:
        POSTGRES_DB: iot_home
        POSTGRES_USER: iot_admin
        POSTGRES_PASSWORD: ${DB_PASSWORD}
      volumes:
        - postgres_data:/var/lib/postgresql/data
        - ./init-db.sql:/docker-entrypoint-initdb.d/init.sql
      ports:
        - "127.0.0.1:5432:5432"
      healthcheck:
        test: ["CMD-SHELL", "pg_isready -U iot_admin -d iot_home"]
        interval: 10s
        timeout: 5s
        retries: 5
      networks:
        - iot-home-network

    # InfluxDB 时序数据库
    influxdb:
      image: influxdb:2.7-alpine
      container_name: iot-home-influxdb
      restart: unless-stopped
      environment:
        DOCKER_INFLUXDB_INIT_MODE: setup
        DOCKER_INFLUXDB_INIT_USERNAME: admin
        DOCKER_INFLUXDB_INIT_PASSWORD: ${INFLUX_PASSWORD}
        DOCKER_INFLUXDB_INIT_ORG: iot-home
        DOCKER_INFLUXDB_INIT_BUCKET: temperature_data
        DOCKER_INFLUXDB_INIT_RETENTION: 365d
        DOCKER_INFLUXDB_INIT_ADMIN_TOKEN: ${INFLUX_TOKEN}
      volumes:
        - influxdb_data:/var/lib/influxdb2
        - influxdb_config:/etc/influxdb2
      ports:
        - "127.0.0.1:8086:8086"
      healthcheck:
        test: ["CMD", "influx", "ping"]
        interval: 10s
        timeout: 5s
        retries: 5
      networks:
        - iot-home-network

    # MQTT Broker
    mosquitto:
      image: eclipse-mosquitto:2
      container_name: iot-home-mosquitto
      restart: unless-stopped
      volumes:
        - ./mosquitto.conf:/mosquitto/config/mosquitto.conf
        - mosquitto_data:/mosquitto/data
        - mosquitto_logs:/mosquitto/log
      ports:
        - "1883:1883"
        - "8083:8083"
      networks:
        - iot-home-network

    # 后端 API 服务
    backend:
      build:
        context: ./backend
        dockerfile: Dockerfile
      container_name: iot-home-backend
      restart: unless-stopped
      environment:
        NODE_ENV: production
        PORT: 3001
        DATABASE_URL: postgresql://iot_admin:${DB_PASSWORD}@postgres:5432/iot_home
        INFLUX_URL: http://influxdb:8086
        INFLUX_TOKEN: ${INFLUX_TOKEN}
        INFLUX_ORG: iot-home
        INFLUX_BUCKET: temperature_data
        MQTT_BROKER: mosquitto
        MQTT_PORT: 1883
        JWT_SECRET: ${JWT_SECRET}
      ports:
        - "127.0.0.1:3001:3001"
      depends_on:
        postgres:
          condition: service_healthy
        influxdb:
          condition: service_healthy
      networks:
        - iot-home-network

    # 前端 Web 服务
    frontend:
      build:
        context: ./web
        dockerfile: Dockerfile
      container_name: iot-home-frontend
      restart: unless-stopped
      environment:
        NEXT_PUBLIC_API_URL: http://localhost:3001
        NEXT_PUBLIC_MQTT_BROKER: localhost
        NEXT_PUBLIC_MQTT_PORT: 8083
      ports:
        - "80:3000"
      depends_on:
        - backend
      networks:
        - iot-home-network

    # Nginx 反向代理
    nginx:
      image: nginx:alpine
      container_name: iot-home-nginx
      restart: unless-stopped
      volumes:
        - ./nginx.conf:/etc/nginx/nginx.conf
        - ./ssl:/etc/nginx/ssl
      ports:
        - "443:443"
      depends_on:
        - frontend
        - backend
      networks:
        - iot-home-network

  volumes:
    postgres_data:
    influxdb_data:
    influxdb_config:
    mosquitto_data:
    mosquitto_logs:

  networks:
    iot-home-network:
      driver: bridge
  ```

### Task 2: 部署脚本

- [ ] 创建部署脚本 `scripts/deploy.sh`
  ```bash
  #!/bin/bash
  set -e

  echo "=== IoT 温度监控系统部署脚本 ==="

  # 检查环境
  command -v docker >/dev/null 2>&1 || { echo "需要安装 Docker"; exit 1; }
  command -v docker-compose >/dev/null 2>&1 || { echo "需要安装 Docker Compose"; exit 1; }

  # 加载环境变量
  if [ -f .env ]; then
    export $(cat .env | xargs)
  else
    echo "错误: 找不到 .env 文件"
    exit 1
  fi

  # 创建数据目录
  mkdir -p data/postgres data/influxdb data/mosquitto

  # 拉取最新镜像
  echo "拉取最新代码..."
  git pull origin main

  # 构建镜像
  echo "构建 Docker 镜像..."
  docker-compose build

  # 启动服务
  echo "启动服务..."
  docker-compose up -d

  # 等待服务就绪
  echo "等待服务就绪..."
  sleep 10

  # 运行数据库迁移
  echo "运行数据库迁移..."
  docker-compose exec backend npx prisma migrate deploy

  # 检查服务状态
  echo "检查服务状态..."
  docker-compose ps

  # 健康检查
  echo "执行健康检查..."
  curl -f http://localhost:3001/api/v1/health || { echo "后端服务未就绪"; exit 1; }

  echo "=== 部署完成 ==="
  echo "访问地址: https://localhost"
  ```

- [ ] 创建备份脚本 `scripts/backup.sh`
  ```bash
  #!/bin/bash

  BACKUP_DIR="/backup/iot-home/$(date +%Y%m%d_%H%M%S)"
  mkdir -p $BACKUP_DIR

  echo "开始备份..."

  # 备份 PostgreSQL
  echo "备份 PostgreSQL..."
  docker exec iot-home-postgres pg_dump -U iot_admin iot_home > $BACKUP_DIR/postgres.sql

  # 备份 InfluxDB
  echo "备份 InfluxDB..."
  docker exec iot-home-influxdb influx backup /tmp/backup
  docker cp iot-home-influxdb:/tmp/backup $BACKUP_DIR/influxdb

  # 备份配置文件
  echo "备份配置文件..."
  cp .env $BACKUP_DIR/
  cp docker-compose.yml $BACKUP_DIR/
  cp -r mosquitto.conf $BACKUP_DIR/ 2>/dev/null || true

  # 压缩备份
  tar -czf $BACKUP_DIR.tar.gz -C $(dirname $BACKUP_DIR) $(basename $BACKUP_DIR)
  rm -rf $BACKUP_DIR

  echo "备份完成: $BACKUP_DIR.tar.gz"

  # 清理旧备份（保留30天）
  find /backup/iot-home -name "*.tar.gz" -mtime +30 -delete
  ```

### Task 3: 部署文档

- [ ] 创建部署指南 `docs/deployment-guide.md`
  ```markdown
  # 部署指南

  ## 环境要求

  ### 硬件要求

  | 组件 | 最低配置 | 推荐配置 |
  |:|:---|:---|
  | CPU | 2核 | 4核 |
  | 内存 | 4GB | 8GB |
  | 存储 | 50GB SSD | 100GB SSD |
  | 网络 | 100Mbps | 1Gbps |

  ### 软件要求

  - Docker 20.10+
  - Docker Compose 2.0+
  - Git 2.0+

  ## 安装步骤

  ### 1. 克隆代码

  ```bash
  git clone https://github.com/your-org/iot-home.git
  cd iot-home
  ```

  ### 2. 配置环境变量

  ```bash
  cp .env.example .env
  # 编辑 .env 文件，设置密码和密钥
  nano .env
  ```

  ### 3. 启动服务

  ```bash
  ./scripts/deploy.sh
  ```

  ### 4. 初始化系统

  访问 `https://localhost` 完成初始化配置。

  ## 配置说明

  ### 环境变量

  | 变量 | 说明 | 示例 |
  |:|:---|:---|
  | DB_PASSWORD | PostgreSQL 密码 | your_secure_password |
  | INFLUX_PASSWORD | InfluxDB 管理员密码 | your_secure_password |
  | INFLUX_TOKEN | InfluxDB API Token | random_token_string |
  | JWT_SECRET | JWT 签名密钥 | your_jwt_secret |

  ### 端口映射

  | 服务 | 端口 | 说明 |
  |:|:---:|:---|
  | Web | 80/443 | HTTP/HTTPS |
  | API | 3001 | 后端 API |
  | MQTT | 1883/8083 | MQTT/WebSocket |

  ## 故障排查

  ### 服务无法启动

  1. 检查端口占用: `netstat -tlnp | grep 80`
  2. 检查日志: `docker-compose logs [service]`
  3. 检查磁盘空间: `df -h`

  ### 数据库连接失败

  1. 检查数据库状态: `docker-compose ps postgres`
  2. 检查连接字符串: `cat .env | grep DATABASE_URL`
  3. 手动测试连接: `docker exec -it iot-home-postgres psql -U iot_admin`

  ## 升级流程

  1. 备份数据: `./scripts/backup.sh`
  2. 拉取新版本: `git pull origin main`
  3. 重新部署: `./scripts/deploy.sh`
  4. 验证功能

  ## 回滚流程

  1. 停止服务: `docker-compose down`
  2. 恢复备份: `./scripts/restore.sh [backup-file]`
  3. 启动服务: `docker-compose up -d`
  ```

### Task 4: 用户手册

- [ ] 创建用户操作手册 `docs/user-manual.md`
  ```markdown
  # 用户操作手册

  ## 系统简介

  无线温度检测控制系统用于实时监测管道温度，自动执行加热控制，防止管道冻损。

  ## 登录系统

  1. 打开浏览器，访问系统地址
  2. 输入用户名和密码
  3. 点击"登录"

  ## 仪表盘

  ### 查看温度

  - 首页显示所有传感器组的实时温度
  - 绿色表示正常，红色表示告警
  - 点击卡片查看详情

  ### 控制设备

  - **紧急停止**: 立即停止所有输出
  - **强制加热**: 手动启动加热
  - **切换自动**: 恢复自动控制

  ## 告警处理

  ### 查看告警

  1. 点击顶部告警图标
  2. 或进入"告警记录"页面

  ### 确认告警

  1. 找到未确认告警
  2. 点击"确认"按钮
  3. 可选：添加处理备注

  ## 配置阈值

  1. 进入"系统设置" > "阈值配置"
  2. 修改各通道的阈值参数
  3. 点击"保存"

  ## 常见问题

  ### Q: 温度显示异常？
  A: 检查传感器连接，查看设备状态。

  ### Q: 无法控制设备？
  A: 检查网络连接，确认设备在线。

  ### Q: 收不到告警通知？
  A: 检查通知配置，确认联系方式正确。
  ```

### Task 5: 系统维护手册

- [ ] 创建维护手册 `docs/maintenance-guide.md`
  ```markdown
  # 系统维护手册

  ## 日常检查

  ### 每日检查

  - [ ] 系统状态是否正常
  - [ ] 是否有未处理告警
  - [ ] 磁盘空间是否充足

  ### 每周检查

  - [ ] 查看系统日志
  - [ ] 检查备份是否成功
  - [ ] 验证数据完整性

  ## 监控指标

  ### 关键指标

  | 指标 | 正常范围 | 告警阈值 |
  |:|:---|:---:|
  | CPU 使用率 | <70% | 80% |
  | 内存使用率 | <80% | 90% |
  | 磁盘使用率 | <80% | 90% |
  | 数据库连接数 | <80% | 90% |

  ### 查看监控

  ```bash
  # 系统资源
  docker stats

  # 服务日志
  docker-compose logs -f

  # 数据库性能
  docker exec iot-home-postgres psql -U iot_admin -c "SELECT * FROM pg_stat_activity;"
  ```

  ## 备份恢复

  ### 自动备份

  系统每天自动执行备份，保留30天。

  ### 手动备份

  ```bash
  ./scripts/backup.sh
  ```

  ### 恢复数据

  ```bash
  ./scripts/restore.sh /backup/iot-home/20260227_120000.tar.gz
  ```

  ## 日志管理

  ### 查看日志

  ```bash
  # 全部服务
  docker-compose logs

  # 特定服务
  docker-compose logs backend

  # 实时日志
  docker-compose logs -f backend
  ```

  ### 日志轮转

  日志自动轮转，单个文件最大 100MB，保留 10 个文件。

  ## 性能调优

  ### 数据库优化

  1. 定期执行 VACUUM
  2. 监控慢查询
  3. 调整连接池大小

  ### InfluxDB 优化

  1. 配置数据保留策略
  2. 使用连续查询降采样
  3. 监控写入性能
  ```

---

## Dev Notes

### 部署架构

```
┌─────────────────────────────────────────────────────────┐
│                      生产环境部署                          │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │
│  │   Nginx     │  │   Web App   │  │   API       │     │
│  │  (443/80)   │  │   (3000)    │  │   (3001)    │     │
│  └──────┬──────┘  └─────────────┘  └─────────────┘     │
│         │                                               │
│  ┌──────┴──────────────────────────────────────────┐   │
│  │              Docker Network                        │   │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐          │   │
│  │  │PostgreSQL│  │InfluxDB │  │Mosquitto│          │   │
│  │  │ (5432)  │  │ (8086)  │  │(1883)   │          │   │
│  │  └─────────┘  └─────────┘  └─────────┘          │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### 安全建议

1. **使用 HTTPS**: 配置 SSL 证书
2. **强密码策略**: 所有服务使用强密码
3. **网络隔离**: 数据库不暴露公网
4. **定期更新**: 及时更新 Docker 镜像
5. **访问控制**: 配置防火墙规则

### References

- **[Source: _bmad-output/planning-artifacts/epics-and-stories.md#Epic-5-Story-5.4]**

---

**Story 状态:** ready-for-dev

**创建时间:** 2026-02-27
