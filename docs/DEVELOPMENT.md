# 开发指南

> 无线温度检测控制系统开发文档

## 🏗️ 项目结构

```
iot-home/
├── backend/              # 后端服务 (Next.js + Prisma)
│   ├── src/
│   │   ├── app/         # API 路由
│   │   ├── lib/         # 工具函数和服务
│   │   └── ...
│   ├── prisma/          # 数据库 Schema
│   └── tests/           # 测试文件
├── web/                  # 前端应用 (Vite + React)
│   ├── src/
│   │   ├── pages/       # 页面组件
│   │   ├── components/  # 可复用组件
│   │   └── stores/      # 状态管理
│   └── tests/           # 测试文件
├── e2e/                  # E2E 测试 (Playwright)
├── docker/               # Docker 配置文件
└── docs/                 # 文档
```

## 🚀 本地开发

### 环境准备

- Node.js 20+
- MySQL 8.0
- InfluxDB 2.x
- MQTT Broker (Mosquitto)

### 1. 启动依赖服务

```bash
# 使用 Docker 启动数据库
docker-compose up -d mysql influxdb mosquitto
```

### 2. 后端开发

```bash
cd backend

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env.local
# 编辑 .env.local 设置数据库连接

# 生成 Prisma Client
npx prisma generate

# 运行数据库迁移
npx prisma migrate dev

# 启动开发服务器
npm run dev
```

后端服务将在 http://localhost:3000 启动

### 3. 前端开发

```bash
cd web

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端服务将在 http://localhost:5173 启动

## 🧪 测试

### 后端测试

```bash
cd backend

# 运行所有测试
npm test

# 运行单元测试
npm run test:unit

# 运行 API 测试
npm run test:api

# 运行测试并生成覆盖率报告
npm run test:coverage

# 运行 Newman API 测试
npm run test:newman
```

### 前端测试

```bash
cd web

# 运行 lint
npm run lint

# 构建测试
npm run build
```

### E2E 测试

```bash
cd e2e

# 安装依赖
npm install

# 安装 Playwright 浏览器
npx playwright install

# 运行测试
npm test

# 运行特定浏览器测试
npm test -- --project=chromium

# 查看测试报告
npm run report
```

## 📦 构建与部署

### 构建 Docker 镜像

```bash
# 构建后端镜像
docker build -t iot-home-backend ./backend

# 构建前端镜像
docker build -t iot-home-frontend ./web

# 使用 docker-compose 构建
docker-compose build
```

### 部署到服务器

```bash
# 1. 复制项目到服务器
rsync -avz --exclude=node_modules --exclude=.git . user@server:/opt/iot-home

# 2. 在服务器上启动
cd /opt/iot-home
docker-compose up -d
```

## 🔧 常用命令

### 数据库操作

```bash
# 查看数据库
npx prisma studio

# 创建迁移
npx prisma migrate dev --name migration_name

# 重置数据库
npx prisma migrate reset

# 生成 Client
npx prisma generate
```

### 代码规范

```bash
# 后端代码检查
cd backend && npm run lint

# 前端代码检查
cd web && npm run lint

# 自动修复
cd web && npm run lint:fix
```

## 📝 提交规范

使用 Conventional Commits 规范：

```
feat: 新功能
fix: 修复bug
docs: 文档更新
style: 代码格式（不影响功能的变动）
refactor: 重构
test: 测试相关
chore: 构建过程或辅助工具的变动
```

示例：
```bash
git commit -m "feat: 添加用户管理功能"
git commit -m "fix: 修复登录验证问题"
git commit -m "docs: 更新部署文档"
```

## 🔒 安全最佳实践

1. **不要在代码中硬编码敏感信息**
2. **使用环境变量管理配置**
3. **定期更新依赖包**
4. **对用户输入进行验证**
5. **启用 HTTPS 生产环境**

## 🐛 调试技巧

### 后端调试

```bash
# 启用详细日志
DEBUG=* npm run dev

# 使用 Node.js 调试器
node --inspect-brk node_modules/.bin/next dev
```

### 前端调试

- 使用 React DevTools 浏览器扩展
- 使用 Redux DevTools 调试状态
- 在 VS Code 中配置调试配置

## 📞 获取帮助

- 查看 [README.md](../README.md)
- 提交 [Issue](https://github.com/your-org/iot-home/issues)
- 查阅 [API 文档](../backend/API.md)
