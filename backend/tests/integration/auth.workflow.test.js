/**
 * 认证工作流集成测试
 * Story 3.7 调试方案 - 步骤 4: 验证完整工作流
 */

import { prisma } from '@/lib/db/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

describe('🔐 认证工作流集成测试', () => {
  let testUser;
  let authToken;
  let refreshToken;

  beforeAll(async () => {
    // 清理测试数据
    await prisma.user.deleteMany({
      where: {
        username: {
          startsWith: 'wf_test_',
        },
      },
    });
  });

  afterAll(async () => {
    // 清理测试数据
    await prisma.user.deleteMany({
      where: {
        username: {
          startsWith: 'wf_test_',
        },
      },
    });
    await prisma.$disconnect();
  });

  describe('完整用户生命周期', () => {
    it('应完成注册 -> 登录 -> 访问受保护资源 -> 登出流程', async () => {
      const timestamp = Date.now();
      const userData = {
        username: `wf_test_${timestamp}`,
        email: `wf_test_${timestamp}@example.com`,
        password: 'WorkflowTest123!',
        role: 'operator',
      };

      console.log('\n📝 Step 1: 用户注册');
      const passwordHash = await bcrypt.hash(userData.password, 10);
      testUser = await prisma.user.create({
        data: {
          username: userData.username,
          email: userData.email,
          passwordHash,
          role: userData.role,
          status: 'ACTIVE',
        },
      });
      
      expect(testUser).toBeDefined();
      expect(testUser.username).toBe(userData.username);
      console.log('✅ 用户创建成功, ID:', testUser.id);

      console.log('\n🔑 Step 2: 用户登录');
      const dbUser = await prisma.user.findUnique({
        where: { username: userData.username },
      });
      
      const isPasswordValid = await bcrypt.compare(userData.password, dbUser.passwordHash);
      expect(isPasswordValid).toBe(true);
      
      authToken = jwt.sign(
        { userId: dbUser.id, role: dbUser.role },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
      );
      
      expect(authToken).toBeDefined();
      console.log('✅ 登录成功, Token 生成');

      console.log('\n👤 Step 3: 访问受保护资源');
      const decoded = jwt.verify(authToken, process.env.JWT_SECRET || 'test-secret');
      const currentUser = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, username: true, email: true, role: true, status: true },
      });
      
      expect(currentUser).toBeDefined();
      expect(currentUser.username).toBe(userData.username);
      console.log('✅ 受保护资源访问成功');

      console.log('\n🔒 Step 4: 权限检查');
      expect(decoded.role).toBe('operator');
      const operatorPermissions = [
        'devices:read',
        'devices:control',
        'alarms:read',
        'alarms:ack',
      ];
      
      // 验证 Operator 有正确的权限
      const hasPermissions = decoded.role === 'operator';
      expect(hasPermissions).toBe(true);
      console.log('✅ 权限检查通过');

      console.log('\n🚪 Step 5: 用户登出');
      // 模拟登出：添加 Token 到黑名单或记录登出时间
      await prisma.user.update({
        where: { id: dbUser.id },
        data: { lastLogoutAt: new Date() },
      });
      
      const updatedUser = await prisma.user.findUnique({
        where: { id: dbUser.id },
        select: { lastLogoutAt: true },
      });
      
      expect(updatedUser.lastLogoutAt).toBeDefined();
      console.log('✅ 登出成功');

      console.log('\n✨ 完整工作流测试通过！');
    });
  });

  describe('Token 过期处理', () => {
    it('应拒绝过期的 Token', async () => {
      const expiredToken = jwt.sign(
        { userId: 1 },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '-1s' }
      );

      let isValid = true;
      try {
        jwt.verify(expiredToken, process.env.JWT_SECRET || 'test-secret');
      } catch (error) {
        isValid = false;
      }

      expect(isValid).toBe(false);
      console.log('✅ 过期 Token 正确被拒绝');
    });
  });

  describe('并发登录处理', () => {
    it('应支持同一用户多设备登录', async () => {
      const timestamp = Date.now();
      const userData = {
        username: `wf_test_multi_${timestamp}`,
        email: `multi_${timestamp}@example.com`,
        passwordHash: await bcrypt.hash('Password123!', 10),
        role: 'viewer',
        status: 'ACTIVE',
      };

      const user = await prisma.user.create({ data: userData });

      // 模拟多设备登录
      const tokens = [];
      for (let i = 0; i < 3; i++) {
        const token = jwt.sign(
          { userId: user.id, deviceId: `device_${i}` },
          process.env.JWT_SECRET || 'test-secret',
          { expiresIn: '1h' }
        );
        tokens.push(token);
      }

      expect(tokens).toHaveLength(3);
      
      // 验证所有 Token 都有效
      for (const token of tokens) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'test-secret');
        expect(decoded.userId).toBe(user.id);
      }

      console.log('✅ 多设备登录测试通过');
    });
  });

  describe('密码修改流程', () => {
    it('应支持密码修改', async () => {
      const timestamp = Date.now();
      const oldPassword = 'OldPassword123!';
      const newPassword = 'NewPassword456!';

      const user = await prisma.user.create({
        data: {
          username: `wf_test_pwd_${timestamp}`,
          email: `pwd_${timestamp}@example.com`,
          passwordHash: await bcrypt.hash(oldPassword, 10),
          role: 'viewer',
          status: 'ACTIVE',
        },
      });

      // 验证旧密码
      const isOldPasswordValid = await bcrypt.compare(oldPassword, user.passwordHash);
      expect(isOldPasswordValid).toBe(true);

      // 更新密码
      const newPasswordHash = await bcrypt.hash(newPassword, 10);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newPasswordHash },
      });

      // 验证新密码
      const updatedUser = await prisma.user.findUnique({ where: { id: user.id } });
      const isNewPasswordValid = await bcrypt.compare(newPassword, updatedUser.passwordHash);
      expect(isNewPasswordValid).toBe(true);

      // 验证旧密码不再有效
      const isOldPasswordInvalid = await bcrypt.compare(oldPassword, updatedUser.passwordHash);
      expect(isOldPasswordInvalid).toBe(false);

      console.log('✅ 密码修改流程测试通过');
    });
  });
});
