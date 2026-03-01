# Story 3.7 用户认证与权限 - 调试指南

## 🎯 调试策略

采用 **四层调试法**：
1. **单元测试** - 验证核心逻辑（JWT/密码/RBAC）
2. **API 测试** - 验证端点行为
3. **集成测试** - 验证完整工作流
4. **手动测试** - 验证真实场景

---

## 📋 调试步骤

### 步骤 1: 运行单元测试

```bash
# 测试 JWT 和密码逻辑
npm test -- tests/unit/auth/jwt.test.js

# 测试 RBAC 权限模型
npm test -- tests/unit/auth/rbac.test.js
```

**预期输出：**
```
✅ 生成的 Token: eyJhbGciOiJIUzI1NiIs...
✅ 解码的 Payload: { userId: 1, role: 'admin', iat: ..., exp: ... }
✅ 密码加密结果: $2a$10$...
✅ 密码验证结果: true
```

### 步骤 2: 运行 API 测试

```bash
# 测试认证 API
npm test -- tests/api/auth.test.js
```

**预期输出：**
```
✅ 注册响应: { code: 201, data: { id: 1, ... } }
✅ 登录响应: { code: 200, data: { token: '...', user: {...} } }
✅ 当前用户信息: { code: 200, data: { username: '...', role: '...' } }
```

### 步骤 3: 运行集成测试

```bash
# 测试完整工作流
npm test -- tests/integration/auth.workflow.test.js
```

**预期输出：**
```
📝 Step 1: 用户注册
✅ 用户创建成功, ID: 1
🔑 Step 2: 用户登录
✅ 登录成功, Token 生成
👤 Step 3: 访问受保护资源
✅ 受保护资源访问成功
✨ 完整工作流测试通过！
```

### 步骤 4: 手动 API 测试

#### 4.1 启动后端服务
```bash
cd backend
npm run dev
```

#### 4.2 运行测试脚本
```bash
# 运行完整测试套件
node scripts/test-auth-api.js

# 或指定其他环境
node scripts/test-auth-api.js http://localhost:3001
```

**预期输出：**
```
🧪 Story 3.7 认证 API 测试套件
测试地址: http://localhost:3000

============================================================
📝 测试: 用户注册
============================================================
用户名: testuser_1234567890
邮箱: test_1234567890@example.com
状态码: 201 (45ms)
✅ 注册成功

============================================================
🔑 测试: 用户登录
============================================================
状态码: 200 (32ms)
✅ 登录成功
Token: eyJhbGciOiJIUzI1NiIs...
角色: viewer

...

📊 测试结果总结
✅ 用户注册
✅ 重复注册
✅ 用户登录
✅ 错误密码
✅ 获取当前用户
✅ 无 Token 访问
✅ 用户登出

------------------------------------------------------------
总计: 7 | 通过: 7 | 失败: 0

🎉 所有测试通过！
```

---

## 🔧 手动调试技巧

### 使用 curl 测试

#### 注册
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "debug_user",
    "email": "debug@example.com",
    "password": "Debug123!",
    "role": "viewer"
  }'
```

#### 登录
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "debug_user",
    "password": "Debug123!"
  }'
```

#### 访问受保护资源
```bash
# 保存登录返回的 token
TOKEN="your_jwt_token_here"

curl -X GET http://localhost:3000/api/v1/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

### 使用 Postman/Newman

```bash
# 运行 Newman 测试（包含认证测试）
npm run test:newman
```

---

## 🐛 常见问题排查

### 问题 1: Token 验证失败

**症状：**
```
401 Unauthorized
{ "code": 401, "message": "Invalid token" }
```

**排查步骤：**
1. 检查 `JWT_SECRET` 环境变量是否一致
   ```bash
   echo $JWT_SECRET
   ```

2. 验证 Token 格式
   ```javascript
   // 在测试脚本中添加
   const parts = token.split('.');
   console.log('Token parts:', parts.length); // 应为 3
   ```

3. 检查 Token 是否过期
   ```javascript
   const decoded = jwt.decode(token);
   console.log('Exp:', new Date(decoded.exp * 1000));
   console.log('Now:', new Date());
   ```

### 问题 2: 密码验证失败

**症状：**
```
401 Unauthorized
{ "code": 401, "message": "Invalid credentials" }
```

**排查步骤：**
1. 检查密码哈希算法
   ```bash
   # 数据库中的 hash 应以 $2 开头
   SELECT username, password_hash FROM users WHERE username = 'test';
   ```

2. 验证 bcrypt 版本
   ```javascript
   console.log(bcrypt.getRounds(hash)); // 应为 10
   ```

### 问题 3: RBAC 权限检查失败

**症状：**
```
403 Forbidden
{ "code": 403, "message": "Insufficient permissions" }
```

**排查步骤：**
1. 检查用户角色
   ```javascript
   console.log('User role:', decoded.role);
   console.log('Required permission:', requiredPermission);
   ```

2. 验证权限映射
   ```javascript
   console.log('Role permissions:', ROLE_PERMISSIONS[decoded.role]);
   ```

---

## 📝 调试检查清单

### 实现阶段
- [ ] JWT 工具函数（生成/验证）
- [ ] 密码加密（bcrypt）
- [ ] 用户模型（Prisma）
- [ ] RBAC 权限定义
- [ ] 认证中间件
- [ ] 注册 API
- [ ] 登录 API
- [ ] 登出 API
- [ ] 当前用户 API

### 测试阶段
- [ ] JWT 单元测试通过
- [ ] 密码加密单元测试通过
- [ ] RBAC 单元测试通过
- [ ] API 集成测试通过
- [ ] 工作流集成测试通过
- [ ] 手动测试脚本通过
- [ ] Newman 测试通过

### 安全审查
- [ ] JWT Secret 强度足够（≥32字符）
- [ ] Token 有过期时间
- [ ] 密码使用 bcrypt 加密（salt rounds ≥10）
- [ ] 敏感接口有权限检查
- [ ] 错误信息不泄露敏感信息

---

## 🔍 调试工具

### 1. JWT 调试器
在线工具：https://jwt.io

使用方法：
1. 复制生成的 Token
2. 粘贴到 jwt.io 的 Debugger
3. 验证 Payload 结构
4. 验证 Signature

### 2. 数据库查看
```bash
# 查看用户表
npx prisma studio

# 或 SQL
SELECT id, username, email, role, status, created_at FROM users;
```

### 3. 日志调试
```javascript
// 在关键位置添加日志
console.log('📝 [Auth] 用户登录:', { username, timestamp: new Date() });
console.log('🔑 [Auth] Token 生成:', { userId, role, exp });
console.log('🔒 [Auth] 权限检查:', { role, permission, result });
```

---

## 🎉 完成标准

当以下所有测试通过时，Story 3.7 完成：

```bash
# 1. 单元测试
npm run test:unit  # 通过

# 2. API 测试
npm run test:api   # 通过

# 3. 集成测试
npm run test:integration  # 通过

# 4. 手动测试
node scripts/test-auth-api.js  # 全部通过

# 5. 覆盖率
npm run test:coverage  # ≥ 70%
```

---

## 📚 参考文档

- [JWT 规范](https://tools.ietf.org/html/rfc7519)
- [bcrypt 最佳实践](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [RBAC 模型](https://en.wikipedia.org/wiki/Role-based_access_control)
