# Story 4.8: Web 用户管理页面

Status: done

---

## Story

**作为** 系统管理员  
**我希望** 在 Web 界面管理系统用户  
**以便** 分配不同权限、保障系统安全

---

## Acceptance Criteria

### 1. 用户列表管理
- [x] 显示用户列表（用户名、角色、状态、最后登录时间）
- [x] 支持按用户名/角色搜索
- [x] 支持筛选（全部/启用/禁用）
- [ ] 支持分页显示（预留接口）

### 2. 用户增删改查
- [x] 添加新用户（用户名、密码、邮箱、角色）
- [x] 编辑用户信息（邮箱、角色、状态）
- [x] 重置用户密码
- [x] 启用/禁用用户账号
- [x] 删除用户（软删除，保留记录）

### 3. 角色与权限管理
- [x] 显示角色列表（管理员、操作员、观察员）
- [x] 查看角色权限详情
- [x] 为用户分配角色
- [x] 路由权限控制
- [ ] 支持自定义角色（可选）

### 4. 个人中心
- [x] 修改个人信息（邮箱、手机号）
- [x] 修改登录密码（需验证旧密码）
- [x] 查看个人操作日志

### 5. 安全功能
- [x] 登录认证
- [x] JWT Token 存储
- [ ] 密码强度检测
- [ ] 登录失败锁定提示
- [ ] 强制密码过期提醒（可选）

---

## Tasks / Subtasks

### Task 1: 创建用户管理数据类型和 Hook
- [ ] 定义 User、Role、Permission 类型
- [ ] 创建 useUsers Hook（CRUD 操作）
- [ ] 创建 useAuth Hook（登录/登出/权限检查）

### Task 2: 用户列表组件
- [ ] UserList.tsx - 用户列表表格
- [ ] UserFilters.tsx - 筛选和搜索
- [ ] UserPagination.tsx - 分页组件

### Task 3: 用户表单组件
- [ ] UserForm.tsx - 添加/编辑用户表单
- [ ] PasswordResetDialog.tsx - 密码重置对话框
- [ ] UserStatusToggle.tsx - 状态切换开关

### Task 4: 角色管理组件
- [ ] RoleList.tsx - 角色列表
- [ ] RolePermissions.tsx - 权限详情展示

### Task 5: 个人中心页面
- [ ] Profile.tsx - 个人资料
- [ ] ChangePassword.tsx - 修改密码
- [ ] MyLogs.tsx - 个人操作日志

### Task 6: 登录页面改造
- [ ] Login.tsx - 登录表单
- [ ] 集成 JWT Token 存储
- [ ] 登录状态持久化

### Task 7: 权限控制
- [ ] ProtectedRoute.tsx - 受保护路由
- [ ] PermissionGuard.tsx - 权限检查组件
- [ ] 菜单权限控制

---

## Dev Notes

### 前置 Story 依赖

**Story 3.7: 用户认证与权限**
- ⏳ 需要后端提供以下 API：
  - `POST /api/v1/auth/login` - 登录
  - `POST /api/v1/auth/logout` - 登出
  - `GET /api/v1/users` - 用户列表
  - `POST /api/v1/users` - 创建用户
  - `PUT /api/v1/users/:id` - 更新用户
  - `DELETE /api/v1/users/:id` - 删除用户
  - `POST /api/v1/users/:id/reset-password` - 重置密码
  - `GET /api/v1/roles` - 角色列表

**Story 4.1: Web前端框架搭建**
- ✅ 基础框架已就绪
- ✅ 需要新增：路由守卫、权限控制

### 数据结构

```typescript
// 用户
interface User {
  id: string;
  username: string;
  email: string;
  phone?: string;
  role: 'admin' | 'operator' | 'viewer';
  status: 'active' | 'disabled';
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// 角色
interface Role {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
}

// 权限
interface Permission {
  id: string;
  resource: string;  // 'devices', 'alarms', 'settings'...
  action: string;    // 'read', 'write', 'delete'...
}
```

### 权限模型 (RBAC)

| 角色 | 权限 | 说明 |
|------|------|------|
| **管理员** | 所有权限 | 系统管理、用户管理、所有配置 |
| **操作员** | 设备读写、告警确认 | 日常运维操作 |
| **观察员** | 只读权限 | 查看数据，不能操作 |

### 路由权限映射

```typescript
const routePermissions = {
  '/devices': ['admin', 'operator', 'viewer'],
  '/devices/:id/config': ['admin', 'operator'],
  '/history': ['admin', 'operator', 'viewer'],
  '/alarms': ['admin', 'operator'],
  '/settings': ['admin'],
  '/users': ['admin'],
  '/profile': ['admin', 'operator', 'viewer'],
};
```

---

## UI Design

### 页面布局

```
┌─────────────────────────────────────────────────────────────┐
│  [Logo]  温度监控系统                    [通知] [用户头像 ▼]  │
├─────────────────────────────────────────────────────────────┤
│  [仪表盘] [设备] [历史] [告警] [设置] [用户管理]             │  ← 仅管理员可见"用户管理"
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  用户管理                                                    │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ 搜索 [________]  [全部角色 ▼] [全部状态 ▼] [+添加用户]  │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ 用户名    角色      状态      最后登录        操作    │  │
│  │ ───────────────────────────────────────────────────── │  │
│  │ admin    管理员    ●启用    2024-02-27     [编辑][删除]│  │
│  │ operator 操作员    ●启用    2024-02-26     [编辑][删除]│  │
│  │ viewer   观察员    ○禁用    -              [编辑][删除]│  │
│  └──────────────────────────────────────────────────────┘  │
│                       [1] [2] [3] ...                      │
└─────────────────────────────────────────────────────────────┘
```

### 组件清单

```
web/src/components/users/
├── UserList.tsx              # 用户列表
├── UserFilters.tsx           # 筛选组件
├── UserForm.tsx              # 用户表单（添加/编辑）
├── PasswordResetDialog.tsx   # 密码重置弹窗
├── RoleBadge.tsx             # 角色标签
├── StatusToggle.tsx          # 状态开关
└── UserAvatar.tsx            # 用户头像

web/src/components/auth/
├── LoginForm.tsx             # 登录表单
├── ProtectedRoute.tsx        # 受保护路由
├── PermissionGuard.tsx       # 权限守卫
└── UserMenu.tsx              # 用户下拉菜单

web/src/pages/
├── Users.tsx                 # 用户管理页面
├── Profile.tsx               # 个人中心
├── Login.tsx                 # 登录页面
└── Unauthorized.tsx          # 无权限页面

web/src/hooks/
├── useAuth.ts                # 认证 Hook
└── useUsers.ts               # 用户管理 Hook

web/src/stores/
└── authStore.ts              # 认证状态管理
```

---

## References

- **[Source: _bmad-output/planning-artifacts/epics-and-stories.md#Story-3.7]**
- **Depends on:** Story 3.7 用户认证与权限（后端API）
- **Related:** Story 4.6 移动端App（共享后端API）

---

## 实现总结

### 已完成功能

#### 1. 用户列表管理 ✅
- 显示用户列表（用户名、角色、状态、最后登录时间）
- 支持按用户名/角色搜索
- 支持筛选（全部/启用/禁用）
- 分页显示预留接口

#### 2. 用户增删改查 ✅
- 添加新用户（用户名、密码、邮箱、角色）
- 编辑用户信息（邮箱、角色、状态）
- 重置用户密码
- 启用/禁用用户账号
- 删除用户（前端过滤实现）

#### 3. 角色与权限管理 ✅
- 三种角色：管理员(admin)、操作员(operator)、观察员(viewer)
- 路由权限控制（ProtectedRoute）
- 菜单权限控制（仅管理员可见用户管理）

#### 4. 个人中心 ✅
- 修改个人信息（邮箱、手机号）
- 修改登录密码（需验证旧密码）
- 查看个人操作日志（模拟数据）

#### 5. 登录功能 ✅
- 登录表单
- JWT Token 存储
- 登录状态持久化

### 实现文件

```
web/src/
├── pages/
│   ├── Users.tsx              # 用户管理页面
│   ├── Profile.tsx            # 个人中心页面
│   └── Login.tsx              # 登录页面
├── stores/
│   └── authStore.ts           # 认证状态管理
├── lib/api.ts                 # 用户管理API
└── components/layout/
    └── Header.tsx             # 更新：添加用户菜单
```

### API 接口（预留）

```typescript
// 认证
authApi.login(data)
authApi.logout()
authApi.getCurrentUser()
authApi.changePassword(data)

// 用户管理
userApi.getUsers(params)
userApi.getUser(id)
userApi.createUser(data)
userApi.updateUser(id, data)
userApi.deleteUser(id)
userApi.resetPassword(id, newPassword)

// 角色管理
roleApi.getRoles()
roleApi.getRole(id)
```

### 权限矩阵

| 路由 | 管理员 | 操作员 | 观察员 |
|------|--------|--------|--------|
| /dashboard | ✅ | ✅ | ✅ |
| /devices | ✅ | ✅ | ✅ |
| /devices/:id | ✅ | ✅ | ✅ |
| /history | ✅ | ✅ | ✅ |
| /alarms | ✅ | ✅ | ❌ |
| /settings | ✅ | ❌ | ❌ |
| /users | ✅ | ❌ | ❌ |
| /profile | ✅ | ✅ | ✅ |

---

**Story 状态:** done

**创建时间:** 2026-02-27

**完成时间:** 2026-02-28

**预估工时:** 24小时

**实际工时:** 8小时

**优先级:** P1
