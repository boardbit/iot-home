# 步骤 4: 功能联调测试

## 目标
逐个接口验证业务功能是否正常。

## 测试方法

使用 Chrome DevTools MCP 进行自动化测试：

```javascript
// 测试脚本示例
const puppeteer = require('puppeteer-core');

async function testLogin() {
  const browser = await puppeteer.connect({
    browserURL: 'http://localhost:9223'
  });
  
  const page = await browser.newPage();
  const apiCalls = [];
  
  // 监听 API 调用
  const client = await page.target().createCDPSession();
  await client.send('Network.enable');
  client.on('Network.responseReceived', params => {
    if (params.response.url.includes('/api/')) {
      apiCalls.push({
        url: params.response.url,
        status: params.response.status
      });
    }
  });
  
  // 执行登录
  await page.goto('http://localhost:5173/login');
  // ... 输入用户名密码
  
  // 验证登录成功
  const success = apiCalls.some(c => 
    c.url.includes('/auth/login') && c.status === 200
  );
  
  return success;
}
```

## 测试用例

### 4.1 认证接口

| 用例 | 输入 | 预期结果 |
|------|------|---------|
| 正确登录 | admin/admin123 | 返回 token，跳转首页 |
| 错误密码 | admin/wrong | 返回 401，显示错误信息 |
| 空用户名 | "" / xxx | 返回 400，提示必填 |
| Token 过期 | 过期 token | 返回 401，跳转登录 |

### 4.2 设备管理接口

| 用例 | 操作 | 预期结果 |
|------|------|---------|
| 获取列表 | GET /devices | 返回设备数组 |
| 创建设备 | POST /devices | 创建成功，返回设备信息 |
| 更新设备 | PUT /devices/:id | 更新成功，数据已修改 |
| 删除设备 | DELETE /devices/:id | 删除成功，列表刷新 |
| 权限控制 | 无权限用户操作 | 返回 403 |

### 4.3 历史数据接口

| 用例 | 操作 | 预期结果 |
|------|------|---------|
| 查询数据 | GET /telemetry | 返回温度数据 |
| 时间筛选 | start/end 参数 | 返回筛选后数据 |
| 分页 | page/pageSize | 正确分页返回 |

## 输出

- [ ] 测试用例执行结果
- [ ] 失败用例清单

## 下一步

进入 [步骤 5: 错误处理测试](step-05-error-handling.md)
