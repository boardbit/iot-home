/**
 * RBAC 权限控制
 * Story 3.7: 用户认证与权限
 */

// 角色定义
export const ROLES = {
  ADMIN: 'ADMIN',
  OPERATOR: 'OPERATOR',
  VIEWER: 'VIEWER',
};

// 权限定义
export const PERMISSIONS = {
  // 用户管理
  USERS_READ: 'users:read',
  USERS_CREATE: 'users:create',
  USERS_UPDATE: 'users:update',
  USERS_DELETE: 'users:delete',

  // 设备管理
  DEVICES_READ: 'devices:read',
  DEVICES_CONTROL: 'devices:control',
  DEVICES_CONFIG: 'devices:config',

  // 告警管理
  ALARMS_READ: 'alarms:read',
  ALARMS_ACK: 'alarms:ack',

  // 系统设置
  SETTINGS_READ: 'settings:read',
  SETTINGS_WRITE: 'settings:write',
};

// 角色权限映射
export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: Object.values(PERMISSIONS),
  [ROLES.OPERATOR]: [
    PERMISSIONS.USERS_READ,
    PERMISSIONS.DEVICES_READ,
    PERMISSIONS.DEVICES_CONTROL,
    PERMISSIONS.DEVICES_CONFIG,
    PERMISSIONS.ALARMS_READ,
    PERMISSIONS.ALARMS_ACK,
    PERMISSIONS.SETTINGS_READ,
  ],
  [ROLES.VIEWER]: [
    PERMISSIONS.USERS_READ,
    PERMISSIONS.DEVICES_READ,
    PERMISSIONS.ALARMS_READ,
    PERMISSIONS.SETTINGS_READ,
  ],
};

/**
 * 检查角色是否有指定权限
 * @param {string} role - 用户角色
 * @param {string} permission - 权限标识
 * @returns {boolean}
 */
export function hasPermission(role, permission) {
  const permissions = ROLE_PERMISSIONS[role] || [];
  return permissions.includes(permission);
}

/**
 * 检查角色是否有任一权限
 * @param {string} role - 用户角色
 * @param {string[]} permissions - 权限列表
 * @returns {boolean}
 */
export function hasAnyPermission(role, permissions) {
  return permissions.some((p) => hasPermission(role, p));
}

/**
 * 检查角色是否有所有权限
 * @param {string} role - 用户角色
 * @param {string[]} permissions - 权限列表
 * @returns {boolean}
 */
export function hasAllPermissions(role, permissions) {
  return permissions.every((p) => hasPermission(role, p));
}

/**
 * 获取角色的所有权限
 * @param {string} role - 用户角色
 * @returns {string[]}
 */
export function getRolePermissions(role) {
  return ROLE_PERMISSIONS[role] || [];
}

/**
 * 检查角色是否存在
 * @param {string} role - 角色名称
 * @returns {boolean}
 */
export function isValidRole(role) {
  return Object.values(ROLES).includes(role);
}
