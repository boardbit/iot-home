import { useState, useCallback, useEffect } from 'react';

// 模拟告警数据生成器
function generateMockAlarms(count = 50) {
  const alarms = [];
  const types = ['temperature_high', 'temperature_low', 'device_offline', 'battery_low'];
  
  const deviceNames = ['温度传感器组 A', '温度传感器组 B', '温度传感器组 C', '温度传感器组 D'];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const type = types[Math.floor(Math.random() * types.length)];
    const level = type === 'device_offline' ? 'critical' : 
                  type === 'temperature_high' || type === 'temperature_low' ? 
                  (Math.random() > 0.5 ? 'critical' : 'warning') : 'info';
    
    const statusRandom = Math.random();
    const status = statusRandom > 0.6 ? 'unconfirmed' : 
                                statusRandom > 0.3 ? 'confirmed' : 'resolved';
    
    const deviceIndex = Math.floor(Math.random() * 4);
    const sensorId = Math.floor(Math.random() * 4) + 1;
    const groupId = deviceIndex + 1;
    
    const createdAt = new Date(now.getTime() - Math.random() * 7 * 24 * 60 * 60 * 1000);
    
    let message = '';
    let temperature;
    let threshold;
    
    switch (type) {
      case 'temperature_high':
        temperature = 30 + Math.random() * 5;
        threshold = 30;
        message = `温度过高: ${temperature.toFixed(1)}°C (阈值: ${threshold}°C)`;
        break;
      case 'temperature_low':
        temperature = 15 + Math.random() * 3;
        threshold = 18;
        message = `温度过低: ${temperature.toFixed(1)}°C (阈值: ${threshold}°C)`;
        break;
      case 'device_offline':
        message = '设备离线超过 5 分钟';
        break;
      case 'battery_low':
        temperature = undefined;
        threshold = 20;
        message = `电量不足: ${Math.floor(10 + Math.random() * 10)}% (阈值: ${threshold}%)`;
        break;
    }

    const alarm = {
      id: `ALM-${Date.now()}-${i}`,
      deviceId: `TH00${deviceIndex + 1}`,
      deviceName: deviceNames[deviceIndex],
      groupId,
      sensorId,
      sensorName: `通道${sensorId}`,
      type,
      level,
      status,
      message,
      temperature,
      threshold,
      createdAt,
    };

    if (status !== 'unconfirmed') {
      alarm.confirmedAt = new Date(createdAt.getTime() + Math.random() * 60 * 60 * 1000);
      alarm.confirmedBy = '管理员';
    }
    
    if (status === 'resolved' && alarm.confirmedAt) {
      alarm.resolvedAt = new Date(alarm.confirmedAt.getTime() + Math.random() * 2 * 60 * 60 * 1000);
    }

    alarms.push(alarm);
  }

  return alarms.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

// 计算统计数据
function calculateStatistics(alarms) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

  return {
    total: alarms.length,
    unconfirmed: alarms.filter(a => a.status === 'unconfirmed').length,
    confirmed: alarms.filter(a => a.status === 'confirmed').length,
    resolved: alarms.filter(a => a.status === 'resolved').length,
    critical: alarms.filter(a => a.level === 'critical').length,
    warning: alarms.filter(a => a.level === 'warning').length,
    info: alarms.filter(a => a.level === 'info').length,
    today: alarms.filter(a => a.createdAt >= today).length,
    thisWeek: alarms.filter(a => a.createdAt >= weekAgo).length,
  };
}

// 筛选告警
function filterAlarms(alarms, filters) {
  return alarms.filter(alarm => {
    if (filters.status && filters.status !== 'all' && alarm.status !== filters.status) return false;
    if (filters.level && filters.level !== 'all' && alarm.level !== filters.level) return false;
    if (filters.type && filters.type !== 'all' && alarm.type !== filters.type) return false;
    if (filters.deviceId && alarm.deviceId !== filters.deviceId) return false;
    if (filters.startDate && alarm.createdAt < filters.startDate) return false;
    if (filters.endDate && alarm.createdAt > filters.endDate) return false;
    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      const searchable = `${alarm.deviceName} ${alarm.sensorName} ${alarm.message} ${alarm.id}`.toLowerCase();
      if (!searchable.includes(query)) return false;
    }
    return true;
  });
}

export function useAlarms(initialFilters = {}) {
  const [alarms, setAlarms] = useState([]);
  const [filteredAlarms, setFilteredAlarms] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(true);

  // 初始加载
  useEffect(() => {
    const mockAlarms = generateMockAlarms(80);
    setAlarms(mockAlarms);
    setStatistics(calculateStatistics(mockAlarms));
    setLoading(false);
  }, []);

  // 筛选变化时更新
  useEffect(() => {
    const filtered = filterAlarms(alarms, filters);
    setFilteredAlarms(filtered);
  }, [alarms, filters]);

  // 确认告警
  const confirmAlarm = useCallback((alarmId, confirmedBy = '当前用户') => {
    setAlarms(prev => {
      const updated = prev.map(alarm => {
        if (alarm.id === alarmId && alarm.status === 'unconfirmed') {
          return {
            ...alarm,
            status: 'confirmed',
            confirmedAt: new Date(),
            confirmedBy,
          };
        }
        return alarm;
      });
      setStatistics(calculateStatistics(updated));
      return updated;
    });
  }, []);

  // 批量确认
  const confirmMultiple = useCallback((alarmIds, confirmedBy = '当前用户') => {
    setAlarms(prev => {
      const updated = prev.map(alarm => {
        if (alarmIds.includes(alarm.id) && alarm.status === 'unconfirmed') {
          return {
            ...alarm,
            status: 'confirmed',
            confirmedAt: new Date(),
            confirmedBy,
          };
        }
        return alarm;
      });
      setStatistics(calculateStatistics(updated));
      return updated;
    });
  }, []);

  // 解决告警
  const resolveAlarm = useCallback((alarmId) => {
    setAlarms(prev => {
      const updated = prev.map(alarm => {
        if (alarm.id === alarmId && alarm.status !== 'resolved') {
          return {
            ...alarm,
            status: 'resolved',
            resolvedAt: new Date(),
          };
        }
        return alarm;
      });
      setStatistics(calculateStatistics(updated));
      return updated;
    });
  }, []);

  // 更新筛选条件
  const updateFilters = useCallback((newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  // 重置筛选
  const resetFilters = useCallback(() => {
    setFilters({});
  }, []);

  return {
    alarms: filteredAlarms,
    allAlarms: alarms,
    statistics,
    filters,
    loading,
    confirmAlarm,
    confirmMultiple,
    resolveAlarm,
    updateFilters,
    resetFilters,
  };
}

// 获取告警类型显示文本
export function getAlarmTypeText(type) {
  const map = {
    temperature_high: '温度过高',
    temperature_low: '温度过低',
    device_offline: '设备离线',
    battery_low: '电量不足',
  };
  return map[type];
}

// 获取告警级别显示文本
export function getAlarmLevelText(level) {
  const map = {
    critical: '严重',
    warning: '警告',
    info: '提示',
  };
  return map[level];
}

// 获取告警状态显示文本
export function getAlarmStatusText(status) {
  const map = {
    unconfirmed: '未确认',
    confirmed: '已确认',
    resolved: '已解决',
  };
  return map[status];
}

// 获取告警级别颜色
export function getAlarmLevelColor(level) {
  const map = {
    critical: 'bg-red-500 text-white',
    warning: 'bg-orange-500 text-white',
    info: 'bg-blue-500 text-white',
  };
  return map[level];
}

// 获取告警状态颜色
export function getAlarmStatusColor(status) {
  const map = {
    unconfirmed: 'bg-red-100 text-red-700 border-red-200',
    confirmed: 'bg-orange-100 text-orange-700 border-orange-200',
    resolved: 'bg-green-100 text-green-700 border-green-200',
  };
  return map[status];
}

// 获取告警图标
export function getAlarmIcon(type) {
  const map = {
    temperature_high: '🔥',
    temperature_low: '❄️',
    device_offline: '📡',
    battery_low: '🔋',
  };
  return map[type];
}
