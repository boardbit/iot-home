/**
 * 认证 API 集成测试
 * Story 3.7 调试方案 - 步骤 3: 验证 API 端点
 */

import { POST as registerHandler } from '@/app/api/v1/auth/register/route';
import { POST as loginHandler } from '@/app/api/v1/auth/login/route';
import { POST as logoutHandler } from '@/app/api/v1/auth/logout/route';
import { GET as meHandler } from '@/app/api/v1/auth/me/route';
import { prisma } from '@/lib/db/prisma';

// Mock Prisma
jest.mock('@/lib/db/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}));

// Mock bcrypt
jest.mock('bcryptjs', () => ({
  hash: jest.fn().mockResolvedValue('hashed_password'),
  compare: jest.fn(),
}));

// Mock jwt
jest.mock('jsonwebtoken', () => ({
  sign: jest.fn().mockReturnValue('mock_jwt_token'),
  verify: jest.fn().mockReturnValue({ userId: 1, role: 'admin' }),
}));

describe('🔐 Auth API 集成测试', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/v1/auth/register', () => {
    it('应成功注册新用户', async () => {
      const newUser = {
        id: 1,
        username: 'testuser',
        email: 'test@example.com',
        passwordHash: 'hashed_password',
        role: 'viewer',
        status: 'ACTIVE',
        createdAt: new Date(),
      };

      prisma.user.findUnique.mockResolvedValue(null); // 用户不存在
      prisma.user.create.mockResolvedValue(newUser);

      const request = new Request('http://localhost/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'testuser',
          email: 'test@example.com',
          password: 'Password123!',
          role: 'viewer',
        }),
      });

      const response = await registerHandler(request);
      const data = await response.json();

      console.log('✅ 注册响应:', data);

      expect(response.status).toBe(201);
      expect(data.code).toBe(201);
      expect(data.data).toHaveProperty('id');
      expect(data.data).not.toHaveProperty('passwordHash');
    });

    it('应拒绝重复用户名', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1, username: 'existing' });

      const request = new Request('http://localhost/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'existing',
          email: 'test@example.com',
          password: 'Password123!',
        }),
      });

      const response = await registerHandler(request);
      const data = await response.json();

      console.log('✅ 重复用户名响应:', data);

      expect(response.status).toBe(409);
      expect(data.code).toBe(409);
    });

    it('应拒绝无效输入', async () => {
      const request = new Request('http://localhost/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'ab', // 太短
          email: 'invalid-email',
          password: '123', // 太短
        }),
      });

      const response = await registerHandler(request);

      console.log('✅ 无效输入返回 400');

      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('应成功登录并返回 Token', async () => {
      const bcrypt = require('bcryptjs');
      bcrypt.compare.mockResolvedValue(true);

      prisma.user.findUnique.mockResolvedValue({
        id: 1,
        username: 'testuser',
        email: 'test@example.com',
        passwordHash: 'hashed_password',
        role: 'admin',
        status: 'ACTIVE',
      });

      const request = new Request('http://localhost/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'testuser',
          password: 'Password123!',
        }),
      });

      const response = await loginHandler(request);
      const data = await response.json();

      console.log('✅ 登录响应:', data);

      expect(response.status).toBe(200);
      expect(data.code).toBe(200);
      expect(data.data).toHaveProperty('token');
      expect(data.data).toHaveProperty('user');
      expect(data.data.user.role).toBe('admin');
    });

    it('应拒绝错误的密码', async () => {
      const bcrypt = require('bcryptjs');
      bcrypt.compare.mockResolvedValue(false);

      prisma.user.findUnique.mockResolvedValue({
        id: 1,
        username: 'testuser',
        passwordHash: 'hashed_password',
        status: 'ACTIVE',
      });

      const request = new Request('http://localhost/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'testuser',
          password: 'WrongPassword',
        }),
      });

      const response = await loginHandler(request);
      const data = await response.json();

      console.log('✅ 错误密码响应:', data);

      expect(response.status).toBe(401);
      expect(data.code).toBe(401);
    });

    it('应拒绝不存在的用户', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const request = new Request('http://localhost/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'nonexistent',
          password: 'Password123!',
        }),
      });

      const response = await loginHandler(request);

      expect(response.status).toBe(401);
    });

    it('应拒绝禁用状态的用户', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 1,
        username: 'testuser',
        passwordHash: 'hashed_password',
        status: 'DISABLED',
      });

      const request = new Request('http://localhost/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'testuser',
          password: 'Password123!',
        }),
      });

      const response = await loginHandler(request);
      const data = await response.json();

      console.log('✅ 禁用用户响应:', data);

      expect(response.status).toBe(403);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('应返回当前用户信息', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 1,
        username: 'testuser',
        email: 'test@example.com',
        role: 'admin',
        status: 'ACTIVE',
        lastLoginAt: new Date(),
      });

      const request = new Request('http://localhost/api/v1/auth/me', {
        headers: {
          'Authorization': 'Bearer mock_jwt_token',
        },
      });

      const response = await meHandler(request);
      const data = await response.json();

      console.log('✅ 当前用户信息:', data);

      expect(response.status).toBe(200);
      expect(data.code).toBe(200);
      expect(data.data.username).toBe('testuser');
    });

    it('应拒绝无 Token 的请求', async () => {
      const request = new Request('http://localhost/api/v1/auth/me');

      const response = await meHandler(request);
      const data = await response.json();

      console.log('✅ 无 Token 响应:', data);

      expect(response.status).toBe(401);
    });

    it('应拒绝无效的 Token', async () => {
      const jwt = require('jsonwebtoken');
      jwt.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      const request = new Request('http://localhost/api/v1/auth/me', {
        headers: {
          'Authorization': 'Bearer invalid_token',
        },
      });

      const response = await meHandler(request);

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('应成功登出', async () => {
      const request = new Request('http://localhost/api/v1/auth/logout', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer mock_jwt_token',
        },
      });

      const response = await logoutHandler(request);
      const data = await response.json();

      console.log('✅ 登出响应:', data);

      expect(response.status).toBe(200);
      expect(data.code).toBe(200);
      expect(data.message).toContain('登出');
    });
  });
});

// 导出用于手动测试
export { hasPermission, ROLES, PERMISSIONS } from '../unit/auth/rbac.test';
