/**
 * 密码工具函数
 * Story 3.7: 用户认证与权限
 */

import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/**
 * 加密密码
 * @param {string} password - 明文密码
 * @returns {Promise<string>} 密码哈希
 */
export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * 验证密码
 * @param {string} password - 明文密码
 * @param {string} hash - 密码哈希
 * @returns {Promise<boolean>} 是否匹配
 */
export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

/**
 * 检查密码强度
 * @param {string} password - 明文密码
 * @returns {Object} 检查结果
 */
export function checkPasswordStrength(password) {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  const errors = [];

  if (password.length < minLength) {
    errors.push(`密码长度至少 ${minLength} 位`);
  }
  if (!hasUpperCase) {
    errors.push('需要包含大写字母');
  }
  if (!hasLowerCase) {
    errors.push('需要包含小写字母');
  }
  if (!hasNumbers) {
    errors.push('需要包含数字');
  }
  if (!hasSpecialChar) {
    errors.push('需要包含特殊字符');
  }

  return {
    isValid: errors.length === 0,
    errors,
    strength: password.length >= 12 && hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar ? 'strong' : 'medium',
  };
}
