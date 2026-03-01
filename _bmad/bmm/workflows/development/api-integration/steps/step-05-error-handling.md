# 步骤 5: 错误处理测试

## 目标
确保各种错误场景下前后端都能正确处理。

## 错误场景测试

### 5.1 HTTP 状态码处理

| 状态码 | 场景 | 前端行为 |
|--------|------|---------|
| 400 | 请求参数错误 | 显示表单验证错误 |
| 401 | 未认证 | 清除 token，跳转登录 |
| 403 | 无权限 | 显示权限不足提示 |
| 404 | 资源不存在 | 显示 404 页面 |
| 500 | 服务器错误 | 显示友好错误页面 |
| 503 | 服务不可用 | 显示维护中提示 |

### 5.2 网络错误测试

```javascript
// 模拟网络断开
test('网络断开处理', async () => {
  // 断开网络
  await page.setOfflineMode(true);
  
  // 触发 API 调用
  await page.click('#submit');
  
  // 验证错误提示
  const error = await page.$eval('.error-message', el => el.textContent);
  expect(error).toContain('网络错误');
});
```

### 5.3 超时处理测试

```javascript
// 测试超时重试
test('API 超时重试', async () => {
  // 模拟慢网络
  await page.setRequestInterception(true);
  page.on('request', request => {
    setTimeout(() => request.continue(), 10000); // 延迟 10s
  });
  
  // 触发请求
  await page.click('#load-data');
  
  // 验证超时提示
  await page.waitForSelector('.timeout-error', { timeout: 15000 });
});
```

### 5.4 数据格式错误

| 错误类型 | 示例 | 处理方式 |
|---------|------|---------|
| 缺少必填字段 | `{ name: "" }` | 显示字段必填提示 |
| 类型不匹配 | `temperature: "abc"` | 显示格式错误 |
| 超出范围 | `pageSize: 9999` | 显示范围限制 |
| 非法字符 | `deviceId: "<script>"` | XSS 过滤提示 |

### 5.5 并发冲突

```javascript
// 测试并发修改
test('并发修改处理', async () => {
  // 用户 A 获取设备信息
  const deviceA = await api.getDevice('TH001');
  
  // 用户 B 修改同一设备
  await api.updateDevice('TH001', { name: 'B-Updated' });
  
  // 用户 A 基于旧数据修改
  const response = await api.updateDevice('TH001', { 
    name: 'A-Updated',
    version: deviceA.version 
  });
  
  // 预期返回 409 冲突
  expect(response.code).toBe(409);
});
```

## 输出

- [ ] 错误处理测试报告
- [ ] 未处理错误清单

## 下一步

进入 [步骤 6: 性能基准测试](step-06-performance-test.md)
