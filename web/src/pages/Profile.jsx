import { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { User, Mail, Phone, Shield, Key, Clock, Activity } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';

// 模拟操作日志
const mockLogs = [
  { id: '1', action: '登录系统', timestamp: '2024-02-27T10:30:00Z', ip: '192.168.1.100' },
  { id: '2', action: '修改密码', timestamp: '2024-02-26T15:20:00Z', ip: '192.168.1.100' },
  { id: '3', action: '更新设备配置', timestamp: '2024-02-25T09:15:00Z', ip: '192.168.1.100' },
  { id: '4', action: '确认告警', timestamp: '2024-02-24T14:30:00Z', ip: '192.168.1.101' },
  { id: '5', action: '登录系统', timestamp: '2024-02-23T08:45:00Z', ip: '192.168.1.100' },
];

const roleLabels = {
  admin: '管理员',
  operator: '操作员',
  viewer: '观察员',
};

const roleColors = {
  admin: 'bg-purple-100 text-purple-700',
  operator: 'bg-blue-100 text-blue-700',
  viewer: 'bg-slate-100 text-slate-700',
};

export function Profile() {
  const { user, updateUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState('info');

  // 个人信息编辑状态
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [saving, setSaving] = useState(false);

  // 修改密码状态
  const [passwordData, setPasswordData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // 保存个人信息
  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      // await authApi.updateProfile(editData);
      updateUser({ email: editData.email, phone: editData.phone });
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setSaving(false);
    }
  };

  // 修改密码
  const handleChangePassword = async () => {
    setPasswordError('');
    setPasswordSuccess(false);

    // 验证
    if (!passwordData.oldPassword) {
      setPasswordError('请输入旧密码');
      return;
    }
    if (!passwordData.newPassword) {
      setPasswordError('请输入新密码');
      return;
    }
    if (passwordData.newPassword.length < 6) {
      setPasswordError('新密码长度至少6位');
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('两次输入的新密码不一致');
      return;
    }

    setChangingPassword(true);
    try {
      // await authApi.changePassword({
      //   oldPassword: passwordData.oldPassword,
      //   newPassword: passwordData.newPassword,
      // });
      setPasswordSuccess(true);
      setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      setPasswordError('修改密码失败，请检查旧密码是否正确');
    } finally {
      setChangingPassword(false);
    }
  };

  // 格式化日期
  const formatDate = (dateString) => {
    if (!dateString) return '从未';
    return new Date(dateString).toLocaleString('zh-CN');
  };

  // 如果没有用户信息，显示提示
  if (!user) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-slate-500">请先登录</div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* 页面头部 */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800">个人中心</h1>
          <p className="text-sm text-slate-500 mt-1">管理您的个人资料和账号安全</p>
        </div>

        {/* 用户信息卡片 */}
        <Card className="bg-white border-slate-200">
          <CardContent className="p-6">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center">
                <User className="w-10 h-10 text-blue-600" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-bold text-slate-800">{user.username}</h2>
                  <Badge className={roleColors[user.role]}>{roleLabels[user.role]}</Badge>
                  <Badge
                    className={user.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}
                  >
                    {user.status === 'active' ? '正常' : '已禁用'}
                  </Badge>
                </div>
                <div className="mt-2 space-y-1 text-sm text-slate-500">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    {user.email}
                  </div>
                  {user.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      {user.phone}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    最后登录: {formatDate(user.lastLoginAt)}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-slate-100">
            <TabsTrigger value="info">基本信息</TabsTrigger>
            <TabsTrigger value="password">修改密码</TabsTrigger>
            <TabsTrigger value="logs">操作日志</TabsTrigger>
          </TabsList>

          {/* 基本信息 */}
          <TabsContent value="info" className="space-y-4">
            <Card className="bg-white border-slate-200">
              <CardHeader>
                <CardTitle className="text-slate-800 flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  个人信息
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isEditing ? (
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-slate-700">用户名</label>
                      <Input value={user.username} disabled className="mt-1 bg-slate-50" />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-700">邮箱</label>
                      <Input
                        type="email"
                        value={editData.email}
                        onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-700">手机号</label>
                      <Input
                        value={editData.phone}
                        onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                        className="mt-1"
                        placeholder="请输入手机号"
                      />
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setIsEditing(false);
                          setEditData({ email: user.email, phone: user.phone || '' });
                        }}
                      >
                        取消
                      </Button>
                      <Button onClick={handleSaveProfile} disabled={saving} className="bg-blue-600 hover:bg-blue-700">
                        {saving ? '保存中...' : '保存'}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-slate-500">用户名</label>
                        <p className="mt-1 text-slate-800">{user.username}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-slate-500">角色</label>
                        <div className="mt-1">
                          <Badge className={roleColors[user.role]}>{roleLabels[user.role]}</Badge>
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-slate-500">邮箱</label>
                        <p className="mt-1 text-slate-800">{user.email}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-slate-500">手机号</label>
                        <p className="mt-1 text-slate-800">{user.phone || '未设置'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-slate-500">账号状态</label>
                        <div className="mt-1">
                          <Badge
                            className={
                              user.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                            }
                          >
                            {user.status === 'active' ? '正常' : '已禁用'}
                          </Badge>
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-slate-500">创建时间</label>
                        <p className="mt-1 text-slate-800">{formatDate(user.createdAt)}</p>
                      </div>
                    </div>
                    <div className="pt-4 border-t border-slate-100">
                      <Button
                        onClick={() => setIsEditing(true)}
                        variant="outline"
                        className="border-slate-300"
                      >
                        编辑信息
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 修改密码 */}
          <TabsContent value="password" className="space-y-4">
            <Card className="bg-white border-slate-200">
              <CardHeader>
                <CardTitle className="text-slate-800 flex items-center gap-2">
                  <Key className="w-5 h-5" />
                  修改密码
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {passwordError && (
                  <Alert variant="destructive" className="bg-red-50 border-red-200">
                    <AlertDescription className="text-red-700">{passwordError}</AlertDescription>
                  </Alert>
                )}
                {passwordSuccess && (
                  <Alert className="bg-green-50 border-green-200">
                    <AlertDescription className="text-green-700">密码修改成功</AlertDescription>
                  </Alert>
                )}
                <div>
                  <label className="text-sm font-medium text-slate-700">旧密码 *</label>
                  <Input
                    type="password"
                    value={passwordData.oldPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, oldPassword: e.target.value })}
                    placeholder="请输入当前密码"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">新密码 *</label>
                  <Input
                    type="password"
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                    placeholder="请输入新密码（至少6位）"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">确认新密码 *</label>
                  <Input
                    type="password"
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                    placeholder="请再次输入新密码"
                    className="mt-1"
                  />
                </div>
                <Button
                  onClick={handleChangePassword}
                  disabled={changingPassword}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {changingPassword ? '修改中...' : '修改密码'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 操作日志 */}
          <TabsContent value="logs" className="space-y-4">
            <Card className="bg-white border-slate-200">
              <CardHeader>
                <CardTitle className="text-slate-800 flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  操作日志
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">操作</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">时间</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">IP地址</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mockLogs.map((log) => (
                        <tr key={log.id} className="border-b border-slate-100 last:border-0">
                          <td className="py-3 px-4 text-sm text-slate-800">{log.action}</td>
                          <td className="py-3 px-4 text-sm text-slate-500">{formatDate(log.timestamp)}</td>
                          <td className="py-3 px-4 text-sm text-slate-500">{log.ip}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
