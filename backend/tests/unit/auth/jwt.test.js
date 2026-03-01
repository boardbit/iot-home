/**
 * JWT 认证单元测试
 * Story 3.7 调试方案 - 步骤 1: 验证核心逻辑
 */

import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

// 模拟 JWT 工具函数
const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';
const JWT_EXPIRES_IN = '7d';

/**
 * 生成 JWT Token
 */
function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * 验证 JWT Token
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * 加密密码
 */
async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

/**
 * 验证密码
 */
async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

describe('🔐 JWT 认证核心逻辑调试', () => {
  describe('Token 生成与验证', () => {
    it('应生成有效的 JWT Token', () => {
      const payload = { userId: 1, role: 'admin' };
      const token = generateToken(payload);
      
      console.log('✅ 生成的 Token:', token.substring(0, 50) + '...');
      
      expect(token).toBeDefined();
      expect(token.split('.')).toHaveLength(3); // Header.Payload.Signature
    });

    it('应正确验证有效的 Token', () => {
      const payload = { userId: 1, role: 'admin' };
      const token = generateToken(payload);
      const decoded = verifyToken(token);
      
      console.log('✅ 解码的 Payload:', decoded);
      
      expect(decoded).not.toBeNull();
      expect(decoded.userId).toBe(1);
      expect(decoded.role).toBe('admin');
    });

    it('应拒绝无效的 Token', () => {
      const decoded = verifyToken('invalid.token.here');
      
      console.log('✅ 无效 Token 返回:', decoded);
      
      expect(decoded).toBeNull();
    });

    it('应拒绝过期的 Token', () => {
      // 生成一个立即过期的 token
      const expiredToken = jwt.sign(
        { userId: 1 },
        JWT_SECRET,
        { expiresIn: '-1s' }
      );
      
      const decoded = verifyToken(expiredToken);
      
      console.log('✅ 过期 Token 验证结果:', decoded);
      
      expect(decoded).toBeNull();
    });

    it('应包含正确的 Token 结构', () => {
      const payload = { userId: 123, role: 'operator' };
      const token = generateToken(payload);
      
      // 解码不验证
      const decoded = jwt.decode(token);
      
      console.log('Token 结构检查:');
      console.log('  - Header:', Buffer.from(token.split('.')[0], 'base64').toString());
      console.log('  - Payload 包含 exp:', decoded.exp ? '✅' : '❌');
      console.log('  - Payload 包含 iat:', decoded.iat ? '✅' : '❌');
      
      expect(decoded.exp).toBeDefined();
      expect(decoded.iat).toBeDefined();
      expect(decoded.userId).toBe(123);
    });
  });

  describe('密码加密验证', () => {
    it('应正确加密密码', async () => {
      const password = 'TestPassword123!';
      const hash = await hashPassword(password);
      
      console.log('✅ 密码加密结果:', hash.substring(0, 30) + '...');
      
      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.startsWith('$2')).toBe(true); // bcrypt hash format
    });

    it('应验证正确的密码', async () => {
      const password = 'TestPassword123!';
      const hash = await hashPassword(password);
      const isValid = await verifyPassword(password, hash);
      
      console.log('✅ 密码验证结果:', isValid);
      
      expect(isValid).toBe(true);
    });

    it('应拒绝错误的密码', async () => {
      const password = 'TestPassword123!';
      const hash = await hashPassword(password);
      const isValid = await verifyPassword('WrongPassword', hash);
      
      console.log('✅ 错误密码验证结果:', isValid);
      
      expect(isValid).toBe(false);
    });

    it('相同密码应产生不同哈希（加盐）', async () => {
      const password = 'SamePassword';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);
      
      console.log('✅ 哈希 1:', hash1.substring(0, 30) + '...');
      console.log('✅ 哈希 2:', hash2.substring(0, 30) + '...');
      console.log('✅ 哈希不同:', hash1 !== hash2);
      
      expect(hash1).not.toBe(hash2);
    });
  });
});
