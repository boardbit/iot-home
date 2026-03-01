import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Save, X, Edit2 } from 'lucide-react';

export function SensorConfigTable({ sensors, onUpdate }) {
  const [editingId, setEditingId] = useState(null);
  const [editingValues, setEditingValues] = useState(null);
  const [saving, setSaving] = useState(false);

  // 按组组织传感器
  const groupedSensors = sensors.reduce((acc, sensor) => {
    if (!acc[sensor.groupId]) {
      acc[sensor.groupId] = [];
    }
    acc[sensor.groupId].push(sensor);
    return acc;
  }, {});

  const startEdit = (sensor) => {
    setEditingId(sensor.id);
    setEditingValues({
      id: sensor.id,
      name: sensor.name || '',
      location: sensor.location || '',
      enabled: sensor.enabled,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingValues(null);
  };

  const saveEdit = async () => {
    if (!editingValues) return;

    setSaving(true);
    try {
      // 找到对应的传感器并更新
      const sensor = sensors.find(s => s.id === editingValues.id);
      if (sensor) {
        await updateSensor(sensor.deviceId, {
          groupId: sensor.groupId,
          sensorId: sensor.sensorId,
          name: editingValues.name,
          location: editingValues.location,
          enabled: editingValues.enabled,
        });
        await onUpdate();
      }
    } finally {
      setSaving(false);
      setEditingId(null);
      setEditingValues(null);
    }
  };

  const updateSensor = async (deviceId, sensor) => {
    const response = await fetch(`/api/v1/devices/${deviceId}/config`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        sensors,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to update sensor');
    }
  };

  const getGroupName = (groupId) => {
    const names = ['A', 'B', 'C', 'D'];
    return `传感器组 ${names[groupId - 1] || groupId}`;
  };

  return (
    <div className="space-y-6">
      {Object.entries(groupedSensors)
        .sort(([a], [b]) => parseInt(a) - parseInt(b))
        .map(([groupId, groupSensors]) => (
          <Card key={groupId} className="bg-white border-slate-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg text-slate-800">
                {getGroupName(parseInt(groupId))}
                <Badge variant="secondary" className="ml-2 bg-slate-100 text-slate-600">
                  {groupSensors.filter(s => s.enabled).length}/{groupSensors.length} 启用
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">通道</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">名称</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">位置</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">状态</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-slate-600">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupSensors
                      .sort((a, b) => a.sensorId - b.sensorId)
                      .map((sensor) => (
                        <tr key={sensor.id} className="border-b border-slate-100 last:border-0">
                          <td className="py-3 px-4 text-sm text-slate-700">
                            通道 {sensor.sensorId}
                          </td>
                          <td className="py-3 px-4">
                            {editingId === sensor.id ? (
                              <Input
                                value={editingValues?.name || ''}
                                onChange={(e) =>
                                  setEditingValues(prev => prev ? { ...prev, name: e.target.value } : null)
                                }
                                className="h-8 bg-white border-slate-300"
                                placeholder="传感器名称"
                              />
                            ) : (
                              <span className="text-sm text-slate-700">
                                {sensor.name || `传感器 ${sensor.groupId}-${sensor.sensorId}`}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {editingId === sensor.id ? (
                              <Input
                                value={editingValues?.location || ''}
                                onChange={(e) =>
                                  setEditingValues(prev => prev ? { ...prev, location: e.target.value } : null)
                                }
                                className="h-8 bg-white border-slate-300"
                                placeholder="安装位置"
                              />
                            ) : (
                              <span className="text-sm text-slate-500">
                                {sensor.location || '未设置'}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {editingId === sensor.id ? (
                              <div className="flex items-center gap-2">
                                <Switch
                                  checked={editingValues?.enabled || false}
                                  onCheckedChange={(checked) =>
                                    setEditingValues(prev => prev ? { ...prev, enabled: checked } : null)
                                  }
                                />
                                <span className="text-sm text-slate-600">
                                  {editingValues?.enabled ? '启用' : '禁用'}
                                </span>
                              </div>
                            ) : (
                              <Badge
                                className={sensor.enabled 
                                  ? 'bg-green-100 text-green-700 hover:bg-green-100' 
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-100'
                                }
                              >
                                {sensor.enabled ? '启用' : '禁用'}
                              </Badge>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {editingId === sensor.id ? (
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={saveEdit}
                                  disabled={saving}
                                  className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                                >
                                  <Save className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={cancelEdit}
                                  disabled={saving}
                                  className="h-8 w-8 p-0 text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            ) : (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => startEdit(sensor)}
                                className="h-8 w-8 p-0 text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        ))}
    </div>
  );
}
