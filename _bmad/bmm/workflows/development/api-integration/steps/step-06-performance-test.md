# 步骤 6: 性能基准测试

## 目标
建立关键接口的性能基准，确保响应时间符合要求。

## 性能指标

### 6.1 响应时间标准

| 接口类型 | 目标响应时间 | 可接受最大值 |
|---------|------------|------------|
| 登录认证 | < 500ms | < 1000ms |
| 列表查询 | < 300ms | < 800ms |
| 单条数据 | < 200ms | < 500ms |
| 创建/更新 | < 500ms | < 1500ms |
| 报表导出 | < 5000ms | < 10000ms |

### 6.2 基准测试脚本

```javascript
// 性能测试示例
async function performanceTest(apiCall, iterations = 10) {
  const times = [];
  
  for (let i = 0; i < iterations; i++) {
    const start = Date.now();
    await apiCall();
    const end = Date.now();
    times.push(end - start);
  }
  
  return {
    avg: times.reduce((a, b) => a + b) / times.length,
    min: Math.min(...times),
    max: Math.max(...times),
    p95: percentile(times, 0.95)
  };
}

// 测试登录接口
const loginPerf = await performanceTest(
  () => api.login({ username: 'admin', password: 'admin123' }),
  20
);

console.log('登录接口性能:', loginPerf);
```

### 6.3 Chrome DevTools 性能分析

```javascript
// 使用 Chrome DevTools Protocol 获取性能数据
const client = await page.target().createCDPSession();
await client.send('Performance.enable');

// 执行操作
await page.click('#load-data');
await page.waitForNetworkIdle();

// 获取性能指标
const metrics = await client.send('Performance.getMetrics');
console.log('性能指标:', metrics.metrics);
```

### 6.4 关键接口测试

| 接口 | 测试次数 | 平均响应时间 | P95 | 状态 |
|------|---------|------------|-----|------|
| GET /health | 100 | - | - | 🔄 |
| POST /auth/login | 50 | - | - | 🔄 |
| GET /devices | 50 | - | - | 🔄 |
| GET /devices/:id | 50 | - | - | 🔄 |
| POST /devices | 20 | - | - | 🔄 |
| GET /telemetry | 30 | - | - | 🔄 |
| GET /alarms | 30 | - | - | 🔄 |

### 6.5 并发测试

```bash
# 使用 ab 进行并发测试
ab -n 1000 -c 10 http://localhost:3000/api/v1/health

# 使用 wrk 进行压力测试
wrk -t4 -c100 -d30s http://localhost:3000/api/v1/devices
```

## 输出

- [ ] 性能基准报告
- [ ] 慢接口优化建议

## 下一步

进入 [步骤 7: 联调报告生成](step-07-report.md)
