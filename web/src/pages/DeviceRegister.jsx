import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft, Save } from 'lucide-react';
import { deviceApi } from '@/lib/api';

export function DeviceRegister() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    deviceId: '',
    name: '',
    location: '',
    firmwareVersion: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // 表单验证
    if (!formData.deviceId.trim()) {
      setError('设备ID不能为空');
      return;
    }
    if (!formData.name.trim()) {
      setError('设备名称不能为空');
      return;
    }
    
    // 验证设备ID格式（只允许字母、数字、连字符和下划线）
    const deviceIdRegex = /^[a-zA-Z0-9_-]+$/;
    if (!deviceIdRegex.test(formData.deviceId)) {
      setError('设备ID只能包含字母、数字、连字符和下划线');
      return;
    }

    setSaving(true);
    setError('');
    
    try {
      await deviceApi.createDevice({
        deviceId: formData.deviceId.trim(),
        name: formData.name.trim(),
        location: formData.location.trim() || undefined,
        firmwareVersion: formData.firmwareVersion.trim() || undefined,
      });
      // 注册成功，跳转到设备列表
      navigate('/devices');
    } catch (err) {
      setError('设备注册失败，请检查设备ID是否已存在');
    } finally {
      setSaving(false);
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* 页面头部 */}
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            onClick={() => navigate('/devices')}
            className="border-slate-300"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">注册新设备</h1>
            <p className="text-sm text-slate-500">添加新的温度监控设备到系统</p>
          </div>
        </div>

        {/* 注册表单 */}
        <Card className="max-w-2xl bg-white border-slate-200">
          <CardHeader>
            <CardTitle className="text-slate-800">设备信息</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* 错误提示 */}
              {error && (
                <Alert variant="destructive" className="bg-red-50 border-red-200">
                  <AlertDescription className="text-red-700">{error}</AlertDescription>
                </Alert>
              )}

              {/* 设备ID */}
              <div>
                <label className="text-sm font-medium text-slate-700">
                  设备ID <span className="text-red-500">*</span>
                </label>
                <Input
                  value={formData.deviceId}
                  onChange={(e) => setFormData({ ...formData, deviceId: e.target.value })}
                  placeholder="如: DEV-001"
                  className="mt-1 bg-white border-slate-300"
                  disabled={saving}
                />
                <p className="text-xs text-slate-500 mt-1">
                  唯一标识符，注册后不可修改。只能包含字母、数字、连字符和下划线。
                </p>
              </div>

              {/* 设备名称 */}
              <div>
                <label className="text-sm font-medium text-slate-700">
                  设备名称 <span className="text-red-500">*</span>
                </label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="如: 主控制器A"
                  className="mt-1 bg-white border-slate-300"
                  disabled={saving}
                />
              </div>

              {/* 位置 */}
              <div>
                <label className="text-sm font-medium text-slate-700">位置</label>
                <Input
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="设备安装位置"
                  className="mt-1 bg-white border-slate-300"
                  disabled={saving}
                />
              </div>

              {/* 固件版本 */}
              <div>
                <label className="text-sm font-medium text-slate-700">固件版本</label>
                <Input
                  value={formData.firmwareVersion}
                  onChange={(e) => setFormData({ ...formData, firmwareVersion: e.target.value })}
                  placeholder="如: v1.0.0"
                  className="mt-1 bg-white border-slate-300"
                  disabled={saving}
                />
              </div>

              {/* 提交按钮 */}
              <div className="pt-4 border-t border-slate-100">
                <Button 
                  type="submit" 
                  disabled={saving}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? '注册中...' : '注册设备'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* 提示信息 */}
        <Card className="max-w-2xl bg-blue-50 border-blue-200">
          <CardContent className="py-4">
            <p className="text-sm text-blue-700">
              <strong>提示：</strong>设备注册成功后，系统将自动为该设备创建默认的传感器配置。
              您可以在设备详情页中添加或修改传感器分组。
            </p>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
