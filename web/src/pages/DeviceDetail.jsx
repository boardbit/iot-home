import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ThresholdSettings } from '@/components/devices/ThresholdSettings';
import { SensorConfigTable } from '@/components/devices/SensorConfigTable';
import { SensorGroupManager } from '@/components/devices/SensorGroupManager';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { deviceApi } from '@/lib/api';

export function DeviceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [device, setDevice] = useState(null);
  const [sensorGroups, setSensorGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('basic');
  const [saving, setSaving] = useState(false);

  // 编辑状态
  const [editName, setEditName] = useState('');
  const [editLocation, setEditLocation] = useState('');

  useEffect(() => {
    if (id) {
      loadDevice();
      loadSensorGroups();
    }
  }, [id]);

  const loadDevice = async () => {
    try {
      setLoading(true);
      const response = await deviceApi.getDevice(id);
      setDevice(response.data);
      setEditName(response.data.name);
      setEditLocation(response.data.location || '');
    } catch (error) {
      console.error('Failed to load device:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSensorGroups = async () => {
    try {
      const response = await deviceApi.getSensorGroups(id);
      setSensorGroups(response.data);
    } catch (error) {
      console.error('Failed to load sensor groups:', error);
      // 如果 API 不可用，从 sensorConfigs 生成分组数据
      setSensorGroups([]);
    }
  };

  const handleUpdateDevice = async () => {
    if (!device) return;
    
    setSaving(true);
    try {
      await deviceApi.updateDevice(id, {
        name,
        location,
      });
      await loadDevice();
    } catch (error) {
      console.error('Failed to update device:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateThresholds = async (thresholds) => {
    await deviceApi.updateConfig(id, thresholds);
    await loadDevice();
  };

  const handleDeleteDevice = async () => {
    if (!confirm('确定要删除此设备吗？此操作不可恢复。')) return;
    
    try {
      await deviceApi.deleteDevice(id);
      navigate('/devices');
    } catch (error) {
      console.error('Failed to delete device:', error);
      alert('删除设备失败');
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      ONLINE,
      OFFLINE,
      ERROR,
      MAINTENANCE,
    };
    const variant = variants[status] || variants.OFFLINE;
    return (
      <Badge className={`${variant.bg} ${variant.text} hover:${variant.bg}`}>
        {variant.label}
      </Badge>
    );
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-slate-500">加载中...</div>
        </div>
      </MainLayout>
    );
  }

  if (!device) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center h-64 space-y-4">
          <div className="text-slate-500">设备不存在或已被删除</div>
          <Button onClick={() => navigate('/devices')}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回设备列表
          </Button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/devices')}
              className="border-slate-300"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              返回
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-slate-800">{device.name}</h1>
              <p className="text-sm text-slate-500">{device.deviceId}</p>
            </div>
            <div className="ml-4">{getStatusBadge(device.status)}</div>
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDeleteDevice}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            删除设备
          </Button>
        </div>

        {/* Tabs */}
        <div className="border-b border-slate-200">
          <nav className="flex gap-6">
            {[
              { id: 'basic', label: '基本信息' },
              { id: 'groups', label: '传感器分组' },
              { id: 'sensors', label: '传感器配置' },
              { id: 'thresholds', label: '阈值设置' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3 text-sm font-medium transition-colors relative ${
                  activeTab === tab.id
                    ? 'text-blue-600'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="pb-8">
          {activeTab === 'basic' && (
            <div className="max-w-2xl space-y-6">
              <Card className="bg-white border-slate-200">
                <CardHeader>
                  <CardTitle className="text-slate-800">设备信息</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-slate-600">设备ID</label>
                      <Input value={device.deviceId} disabled className="mt-1 bg-slate-50" />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">设备名称 *</label>
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="mt-1 bg-white border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">位置</label>
                      <Input
                        value={editLocation}
                        onChange={(e) => setEditLocation(e.target.value)}
                        className="mt-1 bg-white border-slate-300"
                        placeholder="设备安装位置"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">固件版本</label>
                      <Input value={device.firmwareVersion || '未知'} disabled className="mt-1 bg-slate-50" />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">创建时间</label>
                      <Input
                        value={new Date(device.createdAt).toLocaleString()}
                        disabled
                        className="mt-1 bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">最后在线</label>
                      <Input
                        value={device.lastSeen ? new Date(device.lastSeen).toLocaleString() : '从未'}
                        disabled
                        className="mt-1 bg-slate-50"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <Button
                      onClick={handleUpdateDevice}
                      disabled={saving || !editName.trim()}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      {saving ? '保存中...' : '保存修改'}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* 统计信息 */}
              <Card className="bg-white border-slate-200">
                <CardHeader>
                  <CardTitle className="text-slate-800">统计信息</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-slate-50 rounded-lg">
                      <div className="text-2xl font-bold text-slate-800">16</div>
                      <div className="text-sm text-slate-500">传感器总数</div>
                    </div>
                    <div className="text-center p-4 bg-slate-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {device.sensorConfigs?.filter(s => s.enabled).length || 0}
                      </div>
                      <div className="text-sm text-slate-500">已启用</div>
                    </div>
                    <div className="text-center p-4 bg-slate-50 rounded-lg">
                      <div className="text-2xl font-bold text-red-600">
                        {device.alarms?.length || 0}
                      </div>
                      <div className="text-sm text-slate-500">未处理告警</div>
                    </div>
                    <div className="text-center p-4 bg-slate-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">4</div>
                      <div className="text-sm text-slate-500">传感器组</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'groups' && (
            <SensorGroupManager
              deviceId={id}
              groups={sensorGroups}
              onUpdate={loadSensorGroups}
            />
          )}

          {activeTab === 'sensors' && (
            <SensorConfigTable
              sensors={device.sensorConfigs || []}
              onUpdate={loadDevice}
            />
          )}

          {activeTab === 'thresholds' && (
            <ThresholdSettings
              thresholds={device.thresholdConfig}
              onSave={handleUpdateThresholds}
            />
          )}
        </div>
      </div>
    </MainLayout>
  );
}
