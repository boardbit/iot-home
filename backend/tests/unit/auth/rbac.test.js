/**
 * RBAC 权限控制单元测试
 * Story 3.7 调试方案 - 步骤 2: 验证权限模型
 */

// 角色权限定义
const ROLES = {
  ADMIN: 'admin',
  OPERATOR: 'operator',
  VIEWER: 'viewer',
};

// 权限定义
const PERMISSIONS = {
  USERS_READ: 'users:read',
  USERS_CREATE: 'users:create',
  USERS_UPDATE: 'users:update',
  USERS_DELETE: 'users:delete',
  DEVICES_READ: 'devices:read',
  DEVICES_CONTROL: 'devices:control',
  DEVICES_CONFIG: 'devices:config',
  ALARMS_READ: 'alarms:read',
  ALARMS_ACK: 'alarms:ack',
  SETTINGS_READ: 'settings:read',
  SETTINGS_WRITE: 'settings:write',
};

// 角色权限映射
const ROLE_PERMISSIONS = {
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
 * 检查用户是否有权限
 */
function hasPermission(userRole, permission) {
  const permissions = ROLE_PERMISSIONS[userRole] || [];
  return permissions.includes(permission);
}

/**
 * 检查用户是否有任一权限
 */
function hasAnyPermission(userRole, permissions) {
  return permissions.some((p) => hasPermission(userRole, p));
}

/**
 * 检查用户是否有所有权限
 */
function hasAllPermissions(userRole, permissions) {
  return permissions.every((p) => hasPermission(userRole, p));
}

describe('🔐 RBAC 权限模型调试', () => {
  describe('角色权限映射', () => {
    it('应正确定义各角色权限', () => {
      console.log('\n📋 角色权限映射:');
      console.log('Admin 权限数:', ROLE_PERMISSIONS[ROLES.ADMIN].length);
      console.log('Operator 权限数:', ROLE_PERMISSIONS[ROLES.OPERATOR].length);
      console.log('Viewer 权限数:', ROLE_PERMISSIONS[ROLES.VIEWER].length);
      
      expect(ROLE_PERMISSIONS[ROLES.ADMIN]).toHaveLength(11);
      expect(ROLE_PERMISSIONS[ROLES.OPERATOR]).toHaveLength(7);
      expect(ROLE_PERMISSIONS[ROLES.VIEWER]).toHaveLength(4);
    });

    it('Admin 应拥有所有权限', () => {
      const allPermissions = Object.values(PERMISSIONS);
      
      allPermissions.forEach((perm) => {
        const has = hasPermission(ROLES.ADMIN, perm);
        if (!has) {
          console.log('❌ Admin 缺少权限:', perm);
        }
        expect(has).toBe(true);
      });
      
      console.log('✅ Admin 拥有所有', allPermissions.length, '个权限');
    });

    it('Operator 应拥有正确的权限集合', () => {
      const expectedPermissions = [
        PERMISSIONS.USERS_READ,
        PERMISSIONS.DEVICES_READ,
        PERMISSIONS.DEVICES_CONTROL,
        PERMISSIONS.DEVICES_CONFIG,
        PERMISSIONS.ALARMS_READ,
        PERMISSIONS.ALARMS_ACK,
        PERMISSIONS.SETTINGS_READ,
      ];
      
      expectedPermissions.forEach((perm) => {
        expect(hasPermission(ROLES.OPERATOR, perm)).toBe(true);
      });
      
      // Operator 不应有用户管理权限
      expect(hasPermission(ROLES.OPERATOR, PERMISSIONS.USERS_CREATE)).toBe(false);
      expect(hasPermission(ROLES.OPERATOR, PERMISSIONS.USERS_DELETE)).toBe(false);
      
      console.log('✅ Operator 权限验证通过');
    });

    it('Viewer 应只有只读权限', () => {
      const viewerPermissions = ROLE_PERMISSIONS[ROLES.VIEWER];
      
      viewerPermissions.forEach((perm) => {
        expect(perm.endsWith(':read')).toBe(true);
      });
      
      expect(hasPermission(ROLES.VIEWER, PERMISSIONS.DEVICES_CONTROL)).toBe(false);
      expect(hasPermission(ROLES.VIEWER, PERMISSIONS.ALARMS_ACK)).toBe(false);
      
      console.log('✅ Viewer 只读权限验证通过');
    });
  });

  describe('权限检查函数', () => {
    it('应正确检查单个权限', () => {
      console.log('\n🔍 单个权限检查测试:');
      
      const testCases = [
        { role: ROLES.ADMIN, perm: PERMISSIONS.USERS_DELETE, expected: true },
        { role: ROLES.OPERATOR, perm: PERMISSIONS.DEVICES_CONTROL, expected: true },
        { role: ROLES.OPERATOR, perm: PERMISSIONS.USERS_DELETE, expected: false },
        { role: ROLES.VIEWER, perm: PERMISSIONS.DEVICES_READ, expected: true },
        { role: ROLES.VIEWER, perm: PERMISSIONS.DEVICES_CONTROL, expected: false },
      ];
      
      testCases.forEach(({ role, perm, expected }) => {
        const result = hasPermission(role, perm);
        const status = result === expected ? '✅' : '❌';
        console.log(`  ${status} ${role} - ${perm}: ${result}`);
        expect(result).toBe(expected);
      });
    });

    it('应正确检查任一权限', () => {
      const permissions = [PERMISSIONS.USERS_CREATE, PERMISSIONS.USERS_DELETE];
      
      expect(hasAnyPermission(ROLES.ADMIN, permissions)).toBe(true);
      expect(hasAnyPermission(ROLES.OPERATOR, permissions)).toBe(false);
      
      console.log('✅ hasAnyPermission 测试通过');
    });

    it('应正确检查所有权限', () => {
      const permissions = [PERMISSIONS.DEVICES_READ, PERMISSIONS.ALARMS_READ];
      
      expect(hasAllPermissions(ROLES.VIEWER, permissions)).toBe(true);
      expect(hasAllPermissions(ROLES.OPERATOR, permissions)).toBe(true);
      
      const adminPerms = [PERMISSIONS.USERS_CREATE, PERMISSIONS.USERS_DELETE];
      expect(hasAllPermissions(ROLES.OPERATOR, adminPerms)).toBe(false);
      
      console.log('✅ hasAllPermissions 测试通过');
    });

    it('应处理无效角色', () => {
      const result = hasPermission('invalid_role', PERMISSIONS.DEVICES_READ);
      
      console.log('✅ 无效角色返回:', result);
      
      expect(result).toBe(false);
    });
  });

  describe('API 端点权限映射', () => {
    // API 端点所需权限
    const API_PERMISSIONS = {
      'GET /api/v1/users': PERMISSIONS.USERS_READ,
      'POST /api/v1/users': PERMISSIONS.USERS_CREATE,
      'PUT /api/v1/users/:id': PERMISSIONS.USERS_UPDATE,
      'DELETE /api/v1/users/:id': PERMISSIONS.USERS_DELETE,
      'GET /api/v1/devices': PERMISSIONS.DEVICES_READ,
      'POST /api/v1/devices/:id/control': PERMISSIONS.DEVICES_CONTROL,
      'POST /api/v1/devices/:id/config': PERMISSIONS.DEVICES_CONFIG,
      'GET /api/v1/alarms': PERMISSIONS.ALARMS_READ,
      'POST /api/v1/alarms/:id/ack': PERMISSIONS.ALARMS_ACK,
    };

    it('应验证各角色对 API 的访问权限', () => {
      console.log('\n🌐 API 访问权限检查:');
      
      Object.entries(API_PERMISSIONS).forEach(([endpoint, permission]) => {
        const adminAccess = hasPermission(ROLES.ADMIN, permission);
        const operatorAccess = hasPermission(ROLES.OPERATOR, permission);
        const viewerAccess = hasPermission(ROLES.VIEWER, permission);
        
        console.log(`  ${endpoint}`);
        console.log(`    Admin: ${adminAccess ? '✅' : '❌'} Operator: ${operatorAccess ? '✅' : '❌'} Viewer: ${viewerAccess ? '✅' : '❌'}`);
        
        expect(adminAccess).toBe(true); // Admin 总是能访问
      });
    });
  });
});
