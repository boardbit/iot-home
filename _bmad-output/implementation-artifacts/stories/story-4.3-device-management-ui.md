# Story 4.3: 设备配置页面

Status: in-progress

---

## Story

**作为** 系统管理员  
**我希望** 在 Web 界面配置设备参数、注册新设备和传感器分组  
**以便** 灵活调整温控策略并扩展系统容量

---

## Acceptance Criteria

基于 Epic 4 Story 4.3 的验收标准:

1. **设备列表页面**
   - [ ] 显示所有设备的卡片/表格视图
   - [ ] 支持按状态筛选（在线/离线/告警）
   - [ ] 支持搜索设备名称和 ID
   - [ ] 显示设备基本信息（名称、位置、状态、最后在线时间）
   - [ ] 点击设备进入详情页

2. **设备详情页**
   - [ ] 显示设备基本信息（可编辑）
   - [ ] 显示 16 路传感器配置表格
   - [ ] 支持修改传感器名称和位置
   - [ ] 支持启用/禁用传感器
   - [ ] 显示阈值配置卡片

3. **阈值配置编辑**
   - [ ] 配置 CH3 报警阈值（默认 25℃）
   - [ ] 配置 CH4 启动/停止阈值（默认 22℃/60℃）
   - [ ] 配置 CH5 触发点和持续时间
   - [ ] 配置 CH6 充电使能
   - [ ] 配置滞回值（hysteresis）
   - [ ] 实时验证阈值合理性（如启动<停止）
   - [ ] 一键恢复默认值

4. **设备注册**
   - [ ] 提供设备注册表单页面
   - [ ] 输入设备ID（必填，唯一标识）
   - [ ] 输入设备名称（必填）
   - [ ] 输入设备位置（可选）
   - [ ] 输入固件版本（可选）
   - [ ] 验证设备ID是否已存在
   - [ ] 注册成功后自动创建默认传感器配置

5. **传感器分组注册**
   - [ ] 在设备详情页添加分组管理功能
   - [ ] 显示现有传感器分组列表（A/B/C/D）
   - [ ] 支持添加新的传感器分组
   - [ ] 为每个分组配置名称和位置
   - [ ] 为每个分组添加4路传感器配置
   - [ ] 支持删除空分组

6. **配置下发**
   - [ ] 保存配置时下发到设备（MQTT）
   - [ ] 显示配置下发状态
   - [ ] 下发失败时显示错误提示
   - [ ] 记录配置变更日志

---

## Tasks / Subtasks

### Task 1: 设备列表页面

- [ ] 创建设备列表页面 `app/devices/page.tsx`
  ```typescript
  'use client';

  import { useEffect, useState } from 'react';
  import { useRouter } from 'next/navigation';
  import { Card, CardContent, CardHeader } from '@/components/ui/card';
  import { Button } from '@/components/ui/button';
  import { Input } from '@/components/ui/input';
  import { Badge } from '@/components/ui/badge';
  import { Search, Plus, Settings } from 'lucide-react';
  import { deviceApi } from '@/services/deviceApi';
  import { Device } from '@/types';

  export default function DevicesPage() {
    const router = useRouter();
    const [devices, setDevices] = useState<Device[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');

    useEffect(() => {
      loadDevices();
    }, []);

    const loadDevices = async () => {
      const response = await deviceApi.getDevices();
      setDevices(response.data.list);
    };

    const filteredDevices = devices.filter((device) => {
      const matchesSearch =
        device.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        device.deviceId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === 'all' || device.status === statusFilter;
      return matchesSearch && matchesStatus;
    });

    const getStatusBadge = (status: string) => {
      const variants: Record<string, string> = {
        ONLINE: 'bg-success',
        OFFLINE: 'bg-muted',
        ERROR: 'bg-error',
        MAINTENANCE: 'bg-warning',
      };
      return (
        <Badge className={variants[status] || 'bg-muted'}>
          {status === 'ONLINE' && '在线'}
          {status === 'OFFLINE' && '离线'}
          {status === 'ERROR' && '故障'}
          {status === 'MAINTENANCE' && '维护'}
        </Badge>
      );
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">设备管理</h1>
          <Button onClick={() => router.push('/devices/register')}>
            <Plus className="mr-2 h-4 w-4" />
            注册设备
          </Button>
        </div>

        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索设备名称或ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border px-3 py-2"
          >
            <option value="all">全部状态</option>
            <option value="ONLINE">在线</option>
            <option value="OFFLINE">离线</option>
            <option value="ERROR">故障</option>
          </select>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDevices.map((device) => (
            <Card
              key={device.deviceId}
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => router.push(`/devices/${device.deviceId}`)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{device.name}</span>
                  {getStatusBadge(device.status)}
                </div>
                <span className="text-sm text-muted-foreground">
                  {device.deviceId}
                </span>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div>位置: {device.location || '未设置'}</div>
                  <div>固件版本: {device.firmwareVersion || '未知'}</div>
                  <div>
                    最后在线:{' '}
                    {device.lastSeen
                      ? new Date(device.lastSeen).toLocaleString()
                      : '从未'}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }
  ```

### Task 2: 设备详情页

- [ ] 创建设备详情页面 `app/devices/[id]/page.tsx`
  ```typescript
  'use client';

  import { useEffect, useState } from 'react';
  import { useParams } from 'next/navigation';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
  import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
  import { Button } from '@/components/ui/button';
  import { Input } from '@/components/ui/input';
  import { Switch } from '@/components/ui/switch';
  import { deviceApi } from '@/services/deviceApi';
  import { DeviceDetail, SensorConfig, ThresholdConfig } from '@/types';
  import { ThresholdSettings } from '@/components/devices/ThresholdSettings';
  import { SensorConfigTable } from '@/components/devices/SensorConfigTable';

  export default function DeviceDetailPage() {
    const params = useParams();
    const deviceId = params.id as string;
    const [device, setDevice] = useState<DeviceDetail | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      loadDevice();
    }, [deviceId]);

    const loadDevice = async () => {
      try {
        const response = await deviceApi.getDevice(deviceId);
        setDevice(response.data);
      } catch (error) {
        console.error('Failed to load device:', error);
      } finally {
        setLoading(false);
      }
    };

    const handleUpdateDevice = async (updates: Partial<DeviceDetail>) => {
      await deviceApi.updateDevice(deviceId, updates);
      loadDevice();
    };

    const handleUpdateThresholds = async (thresholds: Partial<ThresholdConfig>) => {
      await deviceApi.updateConfig(deviceId, thresholds);
      loadDevice();
    };

    if (loading) return <div>加载中...</div>;
    if (!device) return <div>设备不存在</div>;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">{device.name}</h1>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => window.history.back()}>
              返回
            </Button>
          </div>
        </div>

        <Tabs defaultValue="basic">
          <TabsList>
            <TabsTrigger value="basic">基本信息</TabsTrigger>
            <TabsTrigger value="sensors">传感器配置</TabsTrigger>
            <TabsTrigger value="thresholds">阈值设置</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>设备信息</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">设备ID</label>
                    <Input value={device.deviceId} disabled />
                  </div>
                  <div>
                    <label className="text-sm font-medium">设备名称</label>
                    <Input
                      value={device.name}
                      onChange={(e) =>
                        handleUpdateDevice({ name: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">位置</label>
                    <Input
                      value={device.location || ''}
                      onChange={(e) =>
                        handleUpdateDevice({ location: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">固件版本</label>
                    <Input value={device.firmwareVersion || '未知'} disabled />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sensors">
            <SensorConfigTable
              sensors={device.sensorConfigs}
              onUpdate={loadDevice}
            />
          </TabsContent>

          <TabsContent value="thresholds">
            <ThresholdSettings
              thresholds={device.thresholdConfig}
              onSave={handleUpdateThresholds}
            />
          </TabsContent>
        </Tabs>
      </div>
    );
  }
  ```

### Task 3: 阈值配置组件

- [ ] 创建阈值设置组件 `components/devices/ThresholdSettings.tsx`
  ```typescript
  'use client';

  import { useState } from 'react';
  import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
  import { Button } from '@/components/ui/button';
  import { Input } from '@/components/ui/input';
  import { Switch } from '@/components/ui/switch';
  import { Alert, AlertDescription } from '@/components/ui/alert';
  import { ThresholdConfig } from '@/types';
  import { AlertTriangle, RotateCcw } from 'lucide-react';

  interface ThresholdSettingsProps {
    thresholds: ThresholdConfig | null;
    onSave: (thresholds: Partial<ThresholdConfig>) => void;
  }

  const defaultThresholds: ThresholdConfig = {
    ch3Threshold: 25.0,
    ch4StartThreshold: 22.0,
    ch4StopThreshold: 60.0,
    ch5Trigger35: false,
    ch5Trigger45: false,
    ch5Trigger55: false,
    ch5Duration: 120,
    ch6Enabled: true,
    hysteresis: 2.0,
  };

  export function ThresholdSettings({
    thresholds,
    onSave,
  }: ThresholdSettingsProps) {
    const [values, setValues] = useState<ThresholdConfig>(
      thresholds || defaultThresholds
    );
    const [error, setError] = useState<string>('');
    const [saving, setSaving] = useState(false);

    const validate = (): boolean => {
      if (values.ch4StartThreshold >= values.ch4StopThreshold) {
        setError('CH4 启动温度必须低于停止温度');
        return false;
      }
      if (values.ch3Threshold < -40 || values.ch3Threshold > 85) {
        setError('CH3 阈值必须在 -40°C 到 85°C 之间');
        return false;
      }
      setError('');
      return true;
    };

    const handleSave = async () => {
      if (!validate()) return;

      setSaving(true);
      try {
        await onSave(values);
      } finally {
        setSaving(false);
      }
    };

    const handleReset = () => {
      setValues(defaultThresholds);
      setError('');
    };

    return (
      <div className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {/* CH3 报警阈值 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">CH3 低温报警</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">报警阈值 (°C)</label>
                <Input
                  type="number"
                  step="0.1"
                  value={values.ch3Threshold}
                  onChange={(e) =>
                    setValues({ ...values, ch3Threshold: parseFloat(e.target.value) })
                  }
                />
                <p className="text-xs text-muted-foreground mt-1">
                  当温度 ≤ 此值时触发报警
                </p>
              </div>
            </CardContent>
          </Card>

          {/* CH4 水泵控制 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">CH4 水泵控制</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">启动温度 (°C)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={values.ch4StartThreshold}
                    onChange={(e) =>
                      setValues({
                        ...values,
                        ch4StartThreshold: parseFloat(e.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">停止温度 (°C)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={values.ch4StopThreshold}
                    onChange={(e) =>
                      setValues({
                        ...values,
                        ch4StopThreshold: parseFloat(e.target.value),
                      })
                    }
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                温度 ≤ 启动值时水泵启动，≥ 停止值时停止
              </p>
            </CardContent>
          </Card>

          {/* CH5 滑油泵控制 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">CH5 滑油泵控制</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {[
                  { key: 'ch5Trigger35', label: '35°C 触发', color: 'text-yellow-600' },
                  { key: 'ch5Trigger45', label: '45°C 触发', color: 'text-orange-600' },
                  { key: 'ch5Trigger55', label: '55°C 触发', color: 'text-red-600' },
                ].map(({ key, label, color }) => (
                  <div key={key} className="flex items-center justify-between">
                    <span className={color}>{label}</span>
                    <Switch
                      checked={values[key as keyof ThresholdConfig] as boolean}
                      onCheckedChange={(checked) =>
                        setValues({ ...values, [key]: checked })
                      }
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="text-sm font-medium">运行时长 (秒)</label>
                <Input
                  type="number"
                  value={values.ch5Duration}
                  onChange={(e) =>
                    setValues({ ...values, ch5Duration: parseInt(e.target.value) })
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* CH6 充电控制 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">CH6 充电控制</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span>启用充电</span>
                <Switch
                  checked={values.ch6Enabled}
                  onCheckedChange={(checked) =>
                    setValues({ ...values, ch6Enabled: checked })
                  }
                />
              </div>
              <p className="text-xs text-muted-foreground">
                当 CH4 和 CH5 都停止时允许充电
              </p>
            </CardContent>
          </Card>
        </div>

        {/* 滞回值设置 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">滞回控制</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-w-xs">
              <label className="text-sm font-medium">滞回值 (°C)</label>
              <Input
                type="number"
                step="0.1"
                value={values.hysteresis}
                onChange={(e) =>
                  setValues({ ...values, hysteresis: parseFloat(e.target.value) })
                }
              />
              <p className="text-xs text-muted-foreground mt-1">
                防止控制频繁切换的缓冲值
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 操作按钮 */}
        <div className="flex gap-4">
          <Button onClick={handleSave} disabled={saving}>
            {saving ? '保存中...' : '保存配置'}
          </Button>
          <Button variant="outline" onClick={handleReset}>
            <RotateCcw className="mr-2 h-4 w-4" />
            恢复默认
          </Button>
        </div>
      </div>
    );
  }
  ```

### Task 4: 设备注册页面

- [ ] 创建设备注册页面 `pages/DeviceRegister.tsx`
  ```typescript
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

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.deviceId.trim() || !formData.name.trim()) {
        setError('设备ID和名称不能为空');
        return;
      }

      setSaving(true);
      try {
        await deviceApi.createDevice(formData);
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
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => navigate('/devices')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              返回
            </Button>
            <h1 className="text-2xl font-bold">注册新设备</h1>
          </div>

          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>设备信息</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                <div>
                  <label className="text-sm font-medium">设备ID *</label>
                  <Input
                    value={formData.deviceId}
                    onChange={(e) => setFormData({ ...formData, deviceId: e.target.value })}
                    placeholder="如: DEV-001"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">设备名称 *</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="如: 主控制器A"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">位置</label>
                  <Input
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="设备安装位置"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">固件版本</label>
                  <Input
                    value={formData.firmwareVersion}
                    onChange={(e) => setFormData({ ...formData, firmwareVersion: e.target.value })}
                    placeholder="如: v1.0.0"
                  />
                </div>
                <Button type="submit" disabled={saving}>
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? '注册中...' : '注册设备'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    );
  }
  ```

### Task 5: 传感器分组管理组件

- [ ] 创建分组管理组件 `components/devices/SensorGroupManager.tsx`
  ```typescript
  import { useState } from 'react';
  import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
  import { Button } from '@/components/ui/button';
  import { Input } from '@/components/ui/input';
  import { Badge } from '@/components/ui/badge';
  import { Plus, Trash2, Edit2 } from 'lucide-react';

  interface SensorGroup {
    id: number;
    name: string;
    location: string;
    sensorCount: number;
  }

  interface SensorGroupManagerProps {
    deviceId: string;
    groups: SensorGroup[];
    onUpdate: () => void;
  }

  export function SensorGroupManager({ deviceId, groups, onUpdate }: SensorGroupManagerProps) {
    const [editingId, setEditingId] = useState<number | null>(null);
    const [newGroupName, setNewGroupName] = useState('');
    const [newGroupLocation, setNewGroupLocation] = useState('');

    const handleAddGroup = async () => {
      if (!newGroupName.trim()) return;
      // API call to add group
      await deviceApi.addSensorGroup(deviceId, {
        name: newGroupName,
        location: newGroupLocation,
      });
      setNewGroupName('');
      setNewGroupLocation('');
      onUpdate();
    };

    const handleDeleteGroup = async (groupId: number) => {
      if (!confirm('确定要删除此分组吗？')) return;
      await deviceApi.deleteSensorGroup(deviceId, groupId);
      onUpdate();
    };

    return (
      <div className="space-y-4">
        {/* 添加新分组 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">添加传感器分组</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4">
              <Input
                placeholder="分组名称"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
              />
              <Input
                placeholder="位置"
                value={newGroupLocation}
                onChange={(e) => setNewGroupLocation(e.target.value)}
              />
              <Button onClick={handleAddGroup}>
                <Plus className="mr-2 h-4 w-4" />
                添加
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 分组列表 */}
        <div className="grid gap-4 md:grid-cols-2">
          {groups.map((group) => (
            <Card key={group.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">{group.name}</h3>
                    <p className="text-sm text-slate-500">{group.location}</p>
                    <Badge variant="secondary">{group.sensorCount} 路传感器</Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm">
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleDeleteGroup(group.id)}
                      disabled={group.sensorCount > 0}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }
  ```

---

## Dev Notes

### 前置 Story 依赖

**Story 4.1: Web前端框架搭建**
- ✅ Next.js 14 + TypeScript 项目结构
- ✅ Radix UI + Tailwind CSS 组件库
- ✅ Zustand 状态管理
- ✅ Axios HTTP 客户端

**Story 3.3: 设备管理服务**
- ✅ 设备管理 API (/api/v1/devices/*)
- ✅ 设备配置 API (/api/v1/devices/{id}/config)

### 与后端 API 集成

| 功能 | API 端点 | 方法 |
|:---|:---|:---:|
| 获取设备列表 | /api/v1/devices | GET |
| 注册新设备 | /api/v1/devices | POST |
| 获取设备详情 | /api/v1/devices/{id} | GET |
| 更新设备信息 | /api/v1/devices/{id} | PUT |
| 删除设备 | /api/v1/devices/{id} | DELETE |
| 更新阈值配置 | /api/v1/devices/{id}/config | POST |
| 添加传感器分组 | /api/v1/devices/{id}/groups | POST |
| 更新传感器分组 | /api/v1/devices/{id}/groups/{groupId} | PUT |
| 删除传感器分组 | /api/v1/devices/{id}/groups/{groupId} | DELETE |

### 项目结构

```
web/src/
├── pages/
│   ├── Devices.tsx              # 设备列表页
│   ├── DeviceDetail.tsx         # 设备详情页
│   └── DeviceRegister.tsx       # 设备注册页
└── components/devices/
    ├── ThresholdSettings.tsx    # 阈值配置组件
    ├── SensorConfigTable.tsx    # 传感器配置表格
    ├── SensorGroupManager.tsx   # 传感器分组管理组件
    ├── DeviceCard.tsx           # 设备卡片组件
    └── DeviceRegisterForm.tsx   # 设备注册表单组件
```

### References

- **[Source: _bmad-output/planning-artifacts/epics-and-stories.md#Epic-4-Story-4.3]**
- **[Source: _bmad-output/planning-artifacts/ux-design-specification.md]**
- **[Source: _bmad-output/implementation-artifacts/stories/story-3.3-device-management.md]**
- **[Source: _bmad-output/implementation-artifacts/stories/story-4.1-frontend-framework.md]**

---

**Story 状态:** in-progress

**创建时间:** 2026-02-27

**更新时间:** 2026-02-28

---

## 变更记录

| 版本 | 日期 | 变更内容 | 作者 |
|------|------|----------|------|
| v1.0.0 | 2026-02-27 | 初始版本 | JZ |
| v1.1.0 | 2026-02-28 | 添加设备注册和传感器分组注册功能 | PM |
