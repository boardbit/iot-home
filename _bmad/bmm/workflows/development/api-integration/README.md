# 前后端 API 联调工作流

## 概述

此工作流帮助开发团队系统性地进行前后端 API 联调，确保：
- 接口定义一致
- 数据格式匹配
- 错误处理完善
- 性能达标

## 快速开始

### 方式 1: 通过 BMAD 架构师 Agent

```bash
# 启动架构师 Agent
/bmad-agent-bmm-architect

# 选择菜单项 [AI] API Integration
```

### 方式 2: 直接执行自动化测试脚本

```bash
# 确保 Chrome DevTools 已启动
# 确保前后端服务运行中

# 执行测试
node scripts/api-integration-test.js
```

### 方式 3: 手动执行工作流步骤

按照以下顺序执行各步骤：

1. [步骤 1: 前置检查](steps/step-01-preflight.md)
2. [步骤 2: API 接口清单核对](steps/step-02-api-checklist.md)
3. [步骤 3: 数据格式验证](steps/step-03-data-validation.md)
4. [步骤 4: 功能联调测试](steps/step-04-functional-test.md)
5. [步骤 5: 错误处理测试](steps/step-05-error-handling.md)
6. [步骤 6: 性能基准测试](steps/step-06-performance-test.md)
7. [步骤 7: 联调报告生成](steps/step-07-report.md)

## 测试范围

### API 接口

- **认证接口**: 登录、登出、获取当前用户
- **设备管理**: 设备 CRUD、传感器分组
- **历史数据**: 温度数据查询、导出
- **告警管理**: 告警查询、确认、统计
- **系统设置**: 阈值配置、通知设置
- **用户管理**: 用户 CRUD、角色权限

### 测试类型

| 测试类型 | 说明 |
|---------|------|
| 功能测试 | 验证业务逻辑正确性 |
| 数据验证 | 检查请求/响应数据格式 |
| 错误处理 | 测试各种错误场景 |
| 性能测试 | 响应时间和并发测试 |

## 输出产物

执行完成后会生成：

```
_bmad-output/
├── api-integration-report-{timestamp}.json  # 详细测试报告
└── api-integration-report-{timestamp}.md    # 可读报告 (可选)
```

## 前置条件

1. **前端服务运行**: `npm run dev` (端口 5173)
2. **后端服务运行**: `npm run dev` (端口 3000/3001)
3. **数据库已初始化**: 执行 `npm run db:seed`
4. **Chrome DevTools**: 端口 9223 可访问

## 常见问题

### Q: 测试脚本无法连接到 Chrome DevTools

确保 Chrome 已启动远程调试：

```bash
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
  --remote-debugging-port=9223
```

### Q: API 测试返回 401

检查数据库中是否存在测试用户：

```bash
cd backend
npm run db:seed
```

### Q: CORS 错误

检查前端 `.env` 配置，确保使用 Vite 代理而非直接调用后端：

```bash
# web/.env
# 注释掉 VITE_API_URL，使用代理
# VITE_API_URL=http://localhost:3000/api
```

## 扩展

可以根据项目需要扩展此工作流：

- 添加更多业务场景测试
- 集成到 CI/CD 流程
- 添加性能基准对比
- 支持多环境测试
