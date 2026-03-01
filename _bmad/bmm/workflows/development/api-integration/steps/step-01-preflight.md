# 步骤 1: 前置检查

## 目标
确认前后端服务正常运行，环境配置正确。

## 检查清单

### 1.1 后端服务检查

```bash
# 检查后端健康状态
curl http://localhost:3000/api/v1/health

# 预期响应
{
  "code": 200,
  "message": "Service is healthy",
  "data": {
    "status": "healthy",
    "services": {
      "postgres": "connected"
    }
  }
}
```

### 1.2 前端服务检查

```bash
# 检查前端是否可访问
curl http://localhost:5173 | head -5

# 预期: 返回 HTML 内容
```

### 1.3 环境配置检查

- [ ] 前端 `.env` 中 API 地址配置正确
- [ ] 后端 CORS 配置允许前端域名
- [ ] 数据库连接正常
- [ ] 必要的环境变量已设置

### 1.4 Chrome DevTools 准备

```bash
# 检查调试端口
curl http://localhost:9223/json/version
```

## 输出

- [ ] 服务状态确认表
- [ ] 环境配置检查报告

## 下一步

前置检查完成后，进入 [步骤 2: API 接口清单核对](step-02-api-checklist.md)
