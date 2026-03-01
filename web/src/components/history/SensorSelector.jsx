import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronDown, ChevronRight, Thermometer } from 'lucide-react';
import { cn } from '@/lib/utils';

// 模拟设备数据结构

// 模拟设备数据
const mockDevices = [
  {
    id: 'TH001',
    name: '温度传感器组 A',
    groups: [
      {
        id: 1,
        name: '传感器组 A',
        sensors: [
          { id: 'TH001-1-1', sensorId: 1, name: '通道1' },
          { id: 'TH001-1-2', sensorId: 2, name: '通道2' },
          { id: 'TH001-1-3', sensorId: 3, name: '通道3' },
          { id: 'TH001-1-4', sensorId: 4, name: '通道4' },
        ],
      },
    ],
  },
  {
    id: 'TH002',
    name: '温度传感器组 B',
    groups: [
      {
        id: 2,
        name: '传感器组 B',
        sensors: [
          { id: 'TH002-2-1', sensorId: 1, name: '通道1' },
          { id: 'TH002-2-2', sensorId: 2, name: '通道2' },
          { id: 'TH002-2-3', sensorId: 3, name: '通道3' },
          { id: 'TH002-2-4', sensorId: 4, name: '通道4' },
        ],
      },
    ],
  },
  {
    id: 'TH003',
    name: '温度传感器组 C',
    groups: [
      {
        id: 3,
        name: '传感器组 C',
        sensors: [
          { id: 'TH003-3-1', sensorId: 1, name: '通道1' },
          { id: 'TH003-3-2', sensorId: 2, name: '通道2' },
          { id: 'TH003-3-3', sensorId: 3, name: '通道3' },
          { id: 'TH003-3-4', sensorId: 4, name: '通道4' },
        ],
      },
    ],
  },
  {
    id: 'TH004',
    name: '温度传感器组 D',
    groups: [
      {
        id: 4,
        name: '传感器组 D',
        sensors: [
          { id: 'TH004-4-1', sensorId: 1, name: '通道1' },
          { id: 'TH004-4-2', sensorId: 2, name: '通道2' },
          { id: 'TH004-4-3', sensorId: 3, name: '通道3' },
          { id: 'TH004-4-4', sensorId: 4, name: '通道4' },
        ],
      },
    ],
  },
];

export function SensorSelector({ value, onChange }) {
  // 确保 value 是数组
  const safeValue = Array.isArray(value) ? value : [];
  
  const [expandedDevices, setExpandedDevices] = useState(
    new Set(mockDevices.map((d) => d.id))
  );

  const toggleDevice = (deviceId) => {
    const newExpanded = new Set(expandedDevices);
    if (newExpanded.has(deviceId)) {
      newExpanded.delete(deviceId);
    } else {
      newExpanded.add(deviceId);
    }
    setExpandedDevices(newExpanded);
  };

  // 获取设备下所有传感器ID
  const getDeviceSensorIds = (device) => {
    return device.groups.flatMap((g) => g.sensors.map((s) => s.id));
  };

  // 获取组下所有传感器ID
  const getGroupSensorIds = (group) => {
    return group.sensors.map((s) => s.id);
  };

  // 检查设备是否全选
  const isDeviceSelected = (device) => {
    const sensorIds = getDeviceSensorIds(device);
    return sensorIds.every((id) => safeValue.includes(id));
  };

  // 检查设备是否部分选中
  const isDevicePartialSelected = (device) => {
    const sensorIds = getDeviceSensorIds(device);
    const selectedCount = sensorIds.filter((id) => safeValue.includes(id)).length;
    return selectedCount > 0 && selectedCount < sensorIds.length;
  };

  // 检查组是否全选
  const isGroupSelected = (group) => {
    const sensorIds = getGroupSensorIds(group);
    return sensorIds.every((id) => safeValue.includes(id));
  };

  // 切换设备选择
  const toggleDeviceSelection = (device) => {
    const sensorIds = getDeviceSensorIds(device);
    if (isDeviceSelected(device)) {
      // 取消全选
      onChange(safeValue.filter((id) => !sensorIds.includes(id)));
    } else {
      // 全选
      const newSelection = [...new Set([...safeValue, ...sensorIds])];
      onChange(newSelection);
    }
  };

  // 切换组选择
  const toggleGroupSelection = (group) => {
    const sensorIds = getGroupSensorIds(group);
    if (isGroupSelected(group)) {
      onChange(safeValue.filter((id) => !sensorIds.includes(id)));
    } else {
      const newSelection = [...new Set([...safeValue, ...sensorIds])];
      onChange(newSelection);
    }
  };

  // 切换单个传感器选择
  const toggleSensorSelection = (sensorId) => {
    if (safeValue.includes(sensorId)) {
      onChange(safeValue.filter((id) => id !== sensorId));
    } else {
      onChange([...safeValue, sensorId]);
    }
  };

  // 全选所有
  const selectAll = () => {
    const allIds = mockDevices.flatMap((d) => getDeviceSensorIds(d));
    onChange(allIds);
  };

  // 取消全选
  const clearAll = () => {
    onChange([]);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Thermometer className="w-4 h-4" />
            传感器选择
          </CardTitle>
          <div className="flex gap-2">
            <Badge variant="secondary">已选 {safeValue.length}/16</Badge>
          </div>
        </div>
        <div className="flex gap-2 mt-2">
          <button
            onClick={selectAll}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            全选
          </button>
          <span className="text-slate-300">|</span>
          <button
            onClick={clearAll}
            className="text-xs text-slate-500 hover:text-slate-700 font-medium"
          >
            清空
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 max-h-[320px] overflow-y-auto">
        {mockDevices.map((device) => (
          <div key={device.id} className="border rounded-lg overflow-hidden">
            {/* 设备层级 */}
            <div
              className={cn(
                'flex items-center gap-2 px-3 py-2 bg-slate-50 cursor-pointer hover:bg-slate-100 transition-colors',
                isDevicePartialSelected(device) && 'bg-blue-50 hover:bg-blue-100'
              )}
              onClick={() => toggleDevice(device.id)}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleDevice(device.id);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                {expandedDevices.has(device.id) ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              <Checkbox
                checked={isDeviceSelected(device)}
                onCheckedChange={() => toggleDeviceSelection(device)}
                onClick={(e) => e.stopPropagation()}
              />
              <span className="text-sm font-medium text-slate-700 flex-1">
                {device.name}
              </span>
            </div>

            {/* 传感器组/传感器 */}
            {expandedDevices.has(device.id) && (
              <div className="px-3 py-2 space-y-2">
                {device.groups.map((group) => (
                  <div key={group.id} className="pl-4">
                    <div className="flex items-center gap-2 py-1">
                      <Checkbox
                        checked={isGroupSelected(group)}
                        onCheckedChange={() => toggleGroupSelection(group)}
                      />
                      <span className="text-sm text-slate-600 font-medium">
                        {group.name}
                      </span>
                    </div>
                    <div className="pl-6 grid grid-cols-2 gap-1">
                      {group.sensors.map((sensor) => (
                        <label
                          key={sensor.id}
                          className="flex items-center gap-2 py-1 cursor-pointer hover:bg-slate-50 rounded px-1"
                        >
                          <Checkbox
                            checked={safeValue.includes(sensor.id)}
                            onCheckedChange={() => toggleSensorSelection(sensor.id)}
                          />
                          <span className="text-sm text-slate-500">
                            {sensor.name}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
