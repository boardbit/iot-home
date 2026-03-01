import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Edit2, Save, X } from 'lucide-react';
import { deviceApi } from '@/lib/api';

export function SensorGroupManager({ deviceId, groups, onUpdate }) {
  const [editingId, setEditingId] = useState(null);
  const [editingValues, setEditingValues] = useState(null);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupLocation, setNewGroupLocation] = useState('');
  const [loading, setLoading] = useState(false);

  // 开始编辑分组
  const startEdit = (group) => {
    setEditingId(group.id);
    setEditingValues({
      id: group.id,
      name: group.name,
      location: group.location || '',
    });
  };

  // 取消编辑
  const cancelEdit = () => {
    setEditingId(null);
    setEditingValues(null);
  };

  // 保存编辑
  const saveEdit = async () => {
    if (!editingValues) return;
    if (!editingValues.name.trim()) {
      alert('分组名称不能为空');
      return;
    }

    setLoading(true);
    try {
      await deviceApi.updateSensorGroup(deviceId, editingValues.id, {
        name: editingValues.name.trim(),
        location: editingValues.location.trim() || undefined,
      });
      setEditingId(null);
      setEditingValues(null);
      onUpdate();
    } catch (error) {
      console.error('Failed to update group:', error);
      alert('更新分组失败');
    } finally {
      setLoading(false);
    }
  };

  // 添加新分组
  const handleAddGroup = async () => {
    if (!newGroupName.trim()) {
      alert('请输入分组名称');
      return;
    }

    setLoading(true);
    try {
      await deviceApi.addSensorGroup(deviceId, {
        name: newGroupName.trim(),
        location: newGroupLocation.trim() || undefined,
      });
      setNewGroupName('');
      setNewGroupLocation('');
      onUpdate();
    } catch (error) {
      console.error('Failed to add group:', error);
      alert('添加分组失败');
    } finally {
      setLoading(false);
    }
  };

  // 删除分组
  const handleDeleteGroup = async (groupId, sensorCount) => {
    if (sensorCount > 0) {
      alert('该分组下还有传感器，无法删除。请先移除所有传感器。');
      return;
    }
    
    if (!confirm('确定要删除此分组吗？此操作不可恢复。')) {
      return;
    }

    setLoading(true);
    try {
      await deviceApi.deleteSensorGroup(deviceId, groupId);
      onUpdate();
    } catch (error) {
      console.error('Failed to delete group:', error);
      alert('删除分组失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 添加新分组 */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg text-slate-800">添加传感器分组</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <Input
              placeholder="分组名称 *"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              className="bg-white border-slate-300"
              disabled={loading}
            />
            <Input
              placeholder="位置"
              value={newGroupLocation}
              onChange={(e) => setNewGroupLocation(e.target.value)}
              className="bg-white border-slate-300"
              disabled={loading}
            />
            <Button 
              onClick={handleAddGroup} 
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 whitespace-nowrap"
            >
              <Plus className="mr-2 h-4 w-4" />
              添加分组
            </Button>
          </div>
          <p className="text-xs text-slate-500">
            添加分组后，您可以为该分组配置最多 4 路温度传感器。
          </p>
        </CardContent>
      </Card>

      {/* 分组列表 */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-800">
          现有分组 ({groups.length})
        </h3>
        
        {groups.length === 0 ? (
          <Card className="bg-slate-50 border-slate-200">
            <CardContent className="py-8 text-center">
              <p className="text-slate-500">暂无传感器分组</p>
              <p className="text-sm text-slate-400 mt-1">
                使用上方表单添加第一个分组
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {groups.map((group) => (
              <Card key={group.id} className="bg-white border-slate-200">
                <CardContent className="p-4">
                  {editingId === group.id ? (
                    // 编辑模式
                    <div className="space-y-3">
                      <Input
                        value={editingValues?.name || ''}
                        onChange={(e) =>
                          setEditingValues(prev => prev ? { ...prev, name: e.target.value } : null)
                        }
                        placeholder="分组名称"
                        className="bg-white border-slate-300"
                        disabled={loading}
                      />
                      <Input
                        value={editingValues?.location || ''}
                        onChange={(e) =>
                          setEditingValues(prev => prev ? { ...prev, location: e.target.value } : null)
                        }
                        placeholder="位置"
                        className="bg-white border-slate-300"
                        disabled={loading}
                      />
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          onClick={saveEdit} 
                          disabled={loading}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Save className="mr-1 h-3 w-3" />
                          保存
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={cancelEdit}
                          disabled={loading}
                          className="border-slate-300"
                        >
                          <X className="mr-1 h-3 w-3" />
                          取消
                        </Button>
                      </div>
                    </div>
                  ) : (
                    // 查看模式
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <h4 className="font-semibold text-slate-800">{group.name}</h4>
                        {group.location && (
                          <p className="text-sm text-slate-500">{group.location}</p>
                        )}
                        <Badge 
                          variant="secondary" 
                          className={group.sensorCount > 0 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-slate-100 text-slate-600'
                          }
                        >
                          {group.sensorCount} 路传感器
                        </Badge>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEdit(group)}
                          disabled={loading}
                          className="h-8 w-8 p-0 text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteGroup(group.id, group.sensorCount)}
                          disabled={loading || group.sensorCount > 0}
                          className="h-8 w-8 p-0 text-slate-500 hover:text-red-600 hover:bg-red-50"
                          title={group.sensorCount > 0 ? '分组内有传感器时无法删除' : '删除分组'}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
