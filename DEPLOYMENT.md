# 无线温度检测控制系统 - 部署文档

> Story 5.1 & 5.4: 系统集成与部署上线

## 📋 部署要求

### 硬件要求
- **CPU**: 2 核及以上
- **内存**: 4GB 及以上
- **磁盘**: 20GB 可用空间
- **网络**: 公网 IP 或内网访问

### 软件要求
- Docker 20.10+
- Docker Compose 2.0+
- (可选) Nginx 或 Traefik 反向代理

## 🚀 快速部署

### 1. 克隆项目

```bash
git clone https://github.com/your-org/iot-home.git
cd iot-home
```

### 2. 配置环境变量

```bash
# 复制示例配置文件
cp .env.example .env

# 编辑 .env 文件，设置安全的密码
nano .env
```

**必须修改的配置项：**
```env
# 数据库密码
MYSQL_ROOT_PASSWORD=your_secure_root_password
MYSQL_PASSWORD=your_secure_mysql_password

# InfluxDB 密码
INFLUX_PASSWORD=your_secure_influx_password
INFLUX_TOKEN=your_secure_influx_token

# JWT 密钥（至少32位）
JWT_SECRET=your_super_secret_jwt_key_min_32_characters
```

### 3. 启动服务

```bash
# 构建并启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 4. 初始化数据库

```bash
# 运行数据库迁移
docker-compose exec backend npx prisma migrate deploy

# (可选) 填充测试数据
docker-compose exec backend npx prisma db seed
```

### 5. 访问系统

- **Web 界面**: http://localhost
- **后端 API**: http://localhost/api/v1
- **健康检查**: http://localhost/api/v1/health

## 🔧 生产环境部署

### 使用 HTTPS

1. 准备 SSL 证书
```bash
mkdir -p docker/nginx/ssl
cp your-cert.pem docker/nginx/ssl/cert.pem
cp your-key.pem docker/nginx/ssl/key.pem
```

2. 修改 Nginx 配置启用 HTTPS
```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    # ... 其他配置
}
```

3. 重启服务
```bash
docker-compose restart frontend
```

### 使用外部数据库

如果需要使用外部 MySQL 或 InfluxDB，修改 `docker-compose.yml`：

```yaml
backend:
  environment:
    DATABASE_URL: mysql://user:pass@your-mysql-host:3306/iot_home
    INFLUX_URL: http://your-influx-host:8086
```

并移除 docker-compose 中的 MySQL/InfluxDB 服务。

## 📊 监控与维护

### 查看服务状态

```bash
# 所有服务状态
docker-compose ps

# 资源使用情况
docker stats

# 后端日志
docker-compose logs -f backend

# 前端日志
docker-compose logs -f frontend

# 数据库日志
docker-compose logs -f mysql
```

### 备份数据

```bash
# 备份 MySQL
docker-compose exec mysql mysqldump -u root -p iot_home > backup.sql

# 备份 InfluxDB
docker-compose exec influxdb influx backup /tmp/backup
docker cp iot-home-influxdb:/tmp/backup ./influxdb-backup
```

### 更新部署

```bash
# 拉取最新代码
git pull origin main

# 重新构建并重启
docker-compose down
docker-compose up -d --build

# 运行数据库迁移
docker-compose exec backend npx prisma migrate deploy
```

## 🔒 安全建议

1. **修改默认密码**: 所有默认密码都应在生产环境前修改
2. **启用防火墙**: 只开放必要的端口 (80, 443, 1883)
3. **定期更新**: 定期更新 Docker 镜像和系统补丁
4. **日志审计**: 定期检查操作日志和异常访问
5. **SSL/TLS**: 生产环境必须使用 HTTPS

## 🐛 故障排查

### 服务无法启动

```bash
# 检查端口占用
sudo lsof -i :80
sudo lsof -i :3000
sudo lsof -i :3306

# 查看详细日志
docker-compose logs [service-name]
```

### 数据库连接失败

```bash
# 检查数据库状态
docker-compose ps mysql
docker-compose logs mysql

# 手动连接测试
docker-compose exec mysql mysql -u root -p
```

### 前端无法访问 API

```bash
# 检查后端健康状态
curl http://localhost/api/v1/health

# 检查 Nginx 配置
docker-compose exec frontend nginx -t
```

## 📚 相关文档

- [API 文档](./backend/API.md)
- [用户手册](./docs/USER_MANUAL.md)
- [开发指南](./docs/DEVELOPMENT.md)

## 📞 支持

遇到问题？请提交 Issue 或联系技术支持。
