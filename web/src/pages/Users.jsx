import { useEffect, useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Search, Plus, Edit2, Key, Trash2, Loader2 } from 'lucide-react';
import { userApi } from '@/lib/api';

const roleLabels = {
  ADMIN: '管理员',
  OPERATOR: '操作员',
  VIEWER: '观察员',
};

const roleColors = {
  ADMIN: 'bg-purple-100 text-purple-700',
  OPERATOR: 'bg-blue-100 text-blue-700',
  VIEWER: 'bg-slate-100 text-slate-700',
};

export function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 0,
  });

  // 对话框状态
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isResetPasswordDialogOpen, setIsResetPasswordDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // 表单状态
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    role: 'VIEWER',
  });
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 加载用户列表
  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        pageSize: pagination.pageSize,
        search: searchQuery || undefined,
        role: roleFilter !== 'all' ? roleFilter.toUpperCase() : undefined,
      };
      
      // 过滤状态需要在获取后处理，因为 API 可能不支持状态过滤
      const response = await userApi.getUsers(params);
      
      if (response.code === 200) {
        let filteredList = response.data.list || [];
        
        // 客户端状态过滤
        if (statusFilter !== 'all') {
          const enabled = statusFilter === 'active';
          filteredList = filteredList.filter(u => u.enabled === enabled);
        }
        
        setUsers(filteredList);
        setPagination({
          page: response.data.page || 1,
          pageSize: response.data.pageSize || 10,
          total: response.data.total || 0,
          totalPages: response.data.totalPages || 0,
        });
      } else {
        alert(`获取用户列表失败: ${response.message}`);
      }
    } catch (error) {
      console.error('Failed to load users:', error);
      alert(`获取用户列表失败: ${error.response?.data?.message || '网络错误'}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [pagination.page, pagination.pageSize, searchQuery, roleFilter]);

  // 创建用户
  const handleCreateUser = async () => {
    if (!formData.username || !formData.password || !formData.email) {
      alert('请填写完整信息: 用户名、密码、邮箱为必填项');
      return;
    }

    setSubmitting(true);
    try {
      const response = await userApi.createUser(formData);
      
      if (response.code === 201) {
        alert(`创建成功: 用户 ${formData.username} 已创建`);
        setIsCreateDialogOpen(false);
        setFormData({ username: '', password: '', email: '', role: 'VIEWER' });
        loadUsers();
      } else {
        alert(`创建失败: ${response.message}`);
      }
    } catch (error) {
      console.error('Failed to create user:', error);
      alert(`创建失败: ${error.response?.data?.message || '网络错误'}`);
    } finally {
      setSubmitting(false);
    }
  };

  // 更新用户
  const handleUpdateUser = async () => {
    if (!selectedUser) return;

    setSubmitting(true);
    try {
      const updateData = {
        email: formData.email,
        role: formData.role,
      };
      
      const response = await userApi.updateUser(selectedUser.id, updateData);
      
      if (response.code === 200) {
        alert(`更新成功: 用户 ${formData.username} 已更新`);
        setIsEditDialogOpen(false);
        setSelectedUser(null);
        loadUsers();
      } else {
        alert(`更新失败: ${response.message}`);
      }
    } catch (error) {
      console.error('Failed to update user:', error);
      alert(`更新失败: ${error.response?.data?.message || '网络错误'}`);
    } finally {
      setSubmitting(false);
    }
  };

  // 删除用户
  const handleDeleteUser = async (userId) => {
    if (!confirm('确定要删除此用户吗？此操作不可恢复。')) return;

    try {
      const response = await userApi.deleteUser(userId);
      
      if (response.code === 200) {
        alert('删除成功: 用户已删除');
        loadUsers();
      } else {
        alert(`删除失败: ${response.message}`);
      }
    } catch (error) {
      console.error('Failed to delete user:', error);
      alert(`删除失败: ${error.response?.data?.message || '网络错误'}`);
    }
  };

  // 切换用户状态
  const handleToggleStatus = async (user) => {
    const newEnabled = !user.enabled;
    try {
      const response = await userApi.updateUser(user.id, { enabled: newEnabled });
      
      if (response.code === 200) {
        alert(`${newEnabled ? '用户已启用' : '用户已禁用'}: 用户 ${user.username} 状态已更新`);
        loadUsers();
      } else {
        alert(`更新失败: ${response.message}`);
      }
    } catch (error) {
      console.error('Failed to update user status:', error);
      alert(`更新失败: ${error.response?.data?.message || '网络错误'}`);
    }
  };

  // 重置密码
  const handleResetPassword = async () => {
    if (!selectedUser || !newPassword) return;

    setSubmitting(true);
    try {
      const response = await userApi.updateUser(selectedUser.id, { password: newPassword });
      
      if (response.code === 200) {
        alert(`密码重置成功: 用户 ${selectedUser.username} 的密码已重置`);
        setIsResetPasswordDialogOpen(false);
        setNewPassword('');
        setSelectedUser(null);
      } else {
        alert(`重置失败: ${response.message}`);
      }
    } catch (error) {
      console.error('Failed to reset password:', error);
      alert(`重置失败: ${error.response?.data?.message || '网络错误'}`);
    } finally {
      setSubmitting(false);
    }
  };

  // 打开编辑对话框
  const openEditDialog = (user) => {
    setSelectedUser(user);
    setFormData({
      username: user.username,
      password: '',
      email: user.email,
      role: user.role,
    });
    setIsEditDialogOpen(true);
  };

  // 打开重置密码对话框
  const openResetPasswordDialog = (user) => {
    setSelectedUser(user);
    setNewPassword('');
    setIsResetPasswordDialogOpen(true);
  };

  // 格式化日期
  const formatDate = (dateString) => {
    if (!dateString) return '从未';
    return new Date(dateString).toLocaleString('zh-CN');
  };

  // 处理分页
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination({ ...pagination, page: newPage });
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* 页面头部 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">用户管理</h1>
            <p className="text-sm text-slate-500 mt-1">管理系统用户账号和权限</p>
          </div>
          <Button
            onClick={() => {
              setFormData({ username: '', password: '', email: '', role: 'VIEWER' });
              setIsCreateDialogOpen(true);
            }}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            添加用户
          </Button>
        </div>

        {/* 筛选栏 */}
        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="搜索用户名或邮箱..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-white border-slate-300"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-[150px] rounded-lg border border-slate-300 px-4 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">全部角色</option>
                <option value="admin">管理员</option>
                <option value="operator">操作员</option>
                <option value="viewer">观察员</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  loadUsers();
                }}
                className="w-[150px] rounded-lg border border-slate-300 px-4 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">全部状态</option>
                <option value="active">启用</option>
                <option value="disabled">禁用</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* 用户列表 */}
        <Card className="bg-white border-slate-200">
          <CardHeader>
            <CardTitle className="text-slate-800">用户列表 ({pagination.total})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">用户名</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">邮箱</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">角色</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">状态</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">最后登录</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-slate-600">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                        <p className="mt-2">加载中...</p>
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        暂无用户数据
                      </td>
                    </tr>
                  ) : (
                    users.map((user) => (
                      <tr key={user.id} className="border-b border-slate-100 last:border-0">
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-800">{user.username}</div>
                        </td>
                        <td className="py-3 px-4 text-sm text-slate-600">{user.email}</td>
                        <td className="py-3 px-4">
                          <Badge className={roleColors[user.role]}>
                            {roleLabels[user.role]}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={user.enabled}
                              onCheckedChange={() => handleToggleStatus(user)}
                            />
                            <span className="text-sm text-slate-600">
                              {user.enabled ? '启用' : '禁用'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm text-slate-500">
                          {formatDate(user.lastLoginAt)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDialog(user)}
                              className="h-8 w-8 p-0 text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openResetPasswordDialog(user)}
                              className="h-8 w-8 p-0 text-slate-500 hover:text-orange-600 hover:bg-orange-50"
                              title="重置密码"
                            >
                              <Key className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteUser(user.id)}
                              className="h-8 w-8 p-0 text-slate-500 hover:text-red-600 hover:bg-red-50"
                              disabled={user.username === 'admin'}
                              title={user.username === 'admin' ? '不能删除管理员账号' : '删除用户'}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* 分页 */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-200">
                <div className="text-sm text-slate-500">
                  共 {pagination.total} 条，第 {pagination.page}/{pagination.totalPages} 页
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                  >
                    上一页
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.totalPages}
                  >
                    下一页
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 创建用户对话框 */}
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-slate-800">添加新用户</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <label className="text-sm font-medium text-slate-700">用户名 *</label>
                <Input
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="请输入用户名"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">密码 *</label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="请输入密码"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">邮箱 *</label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="请输入邮箱"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">角色 *</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full mt-1 rounded-lg border border-slate-300 px-4 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ADMIN">管理员</option>
                  <option value="OPERATOR">操作员</option>
                  <option value="VIEWER">观察员</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                取消
              </Button>
              <Button
                onClick={handleCreateUser}
                disabled={!formData.username || !formData.password || !formData.email || submitting}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                创建用户
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 编辑用户对话框 */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-slate-800">编辑用户</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <label className="text-sm font-medium text-slate-700">用户名</label>
                <Input value={formData.username} disabled className="mt-1 bg-slate-50" />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">邮箱</label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">角色</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full mt-1 rounded-lg border border-slate-300 px-4 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ADMIN">管理员</option>
                  <option value="OPERATOR">操作员</option>
                  <option value="VIEWER">观察员</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                取消
              </Button>
              <Button 
                onClick={handleUpdateUser} 
                disabled={submitting}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                保存修改
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 重置密码对话框 */}
        <Dialog open={isResetPasswordDialogOpen} onOpenChange={setIsResetPasswordDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-slate-800">重置密码</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <p className="text-sm text-slate-500">
                正在为 <strong>{selectedUser?.username}</strong> 重置密码
              </p>
              <div>
                <label className="text-sm font-medium text-slate-700">新密码 *</label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="请输入新密码"
                  className="mt-1"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsResetPasswordDialogOpen(false)}>
                取消
              </Button>
              <Button
                onClick={handleResetPassword}
                disabled={!newPassword || submitting}
                className="bg-orange-600 hover:bg-orange-700"
              >
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                重置密码
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
