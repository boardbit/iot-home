import { useEffect, useState, useCallback } from 'react';

// 模拟数据生成器
function generateMockSensorData(groupId, sensorId) {
  const baseTemp = 22 + Math.random() * 5;
  const isAlarm = baseTemp < 20;
  const isOffline = Math.random() < 0.05;
  
  return {
    id: `${groupId}-${sensorId}`,
    groupId,
    sensorId,
    name: `传感器 ${String.fromCharCode(64 + groupId)}-${sensorId}`,
    temperature: isOffline ? 0 : parseFloat(baseTemp.toFixed(1)),
    battery: isOffline ? 0 : Math.floor(70 + Math.random() * 25),
    signal: isOffline ? -100 : Math.floor(-70 - Math.random() * 15),
    status: isOffline ? 'offline' : isAlarm ? 'alarm' : 'normal',
    lastUpdate: new Date(),
  };
}

// 生成传感器组数据
function generateMockGroupData(groupId) {
  const sensors = Array.from({ length: 4 }, (_, i) => 
    generateMockSensorData(groupId, i + 1)
  );
  
  const onlineSensors = sensors.filter(s => s.status !== 'offline');
  const temps = onlineSensors.map(s => s.temperature);
  const hasAlarm = sensors.some(s => s.status === 'alarm');
  const allOffline = sensors.every(s => s.status === 'offline');
  
  return {
    id: groupId,
    name: `传感器组 ${String.fromCharCode(64 + groupId)}`,
    status: allOffline ? 'offline' : hasAlarm ? 'alarm' : 'online',
    sensors,
    averageTemp: temps.length > 0 
      ? parseFloat((temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1))
      : 0,
    minTemp: temps.length > 0 ? Math.min(...temps) : 0,
    maxTemp: temps.length > 0 ? Math.max(...temps) : 0,
  };
}

// 生成控制状态
function generateMockControlStatus() {
  const heaterOn = Math.random() < 0.4;
  return {
    ch3Alarm: Math.random() < 0.1,
    ch4Pump: Math.random() < 0.3,
    ch4RunningTime: Math.floor(Math.random() * 3600),
    ch5Pump: Math.random() < 0.2,
    ch5RemainingTime: Math.floor(Math.random() * 120),
    ch6Charging: Math.random() < 0.8,
    heaterOn,
    heaterRunningTime: heaterOn ? Math.floor(Math.random() * 7200) : 0,
    heaterPower: heaterOn ? Math.floor(50 + Math.random() * 50) : 0,
  };
}

// 生成历史数据
function generateMockHistoryData(hours = 24) {
  const data = [];
  const now = new Date();
  
  for (let i = 0; i < hours * 12; i++) {
    const timestamp = new Date(now.getTime() - (hours * 60 - i * 5) * 60 * 1000);
    for (let groupId = 1; groupId <= 4; groupId++) {
      data.push({
        timestamp,
        value: 20 + Math.sin(i / 10) * 5 + Math.random() * 2,
        groupId,
      });
    }
  }
  
  return data;
}

export function useRealtimeData(refreshInterval = 5000) {
  const [groups, setGroups] = useState([]);
  const [controlStatus, setControlStatus] = useState(null);
  const [systemOverview, setSystemOverview] = useState(null);
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  // 获取实时数据
  const fetchData = useCallback(async () => {
    try {
      const mockGroups = Array.from({ length: 4 }, (_, i) => 
        generateMockGroupData(i + 1)
      );
      
      const mockControl = generateMockControlStatus();
      
      const onlineCount = mockGroups.filter(g => g.status !== 'offline').length;
      const alarmCount = mockGroups.filter(g => g.status === 'alarm').length;
      const allTemps = mockGroups.flatMap(g => g.sensors.map(s => s.temperature));
      const avgTemp = allTemps.length > 0 
        ? parseFloat((allTemps.reduce((a, b) => a + b, 0) / allTemps.length).toFixed(1))
        : 0;
      
      setGroups(mockGroups);
      setControlStatus(mockControl);
      setSystemOverview({
        onlineDevices: onlineCount,
        totalDevices: 4,
        activeAlarms: alarmCount,
        averageTemp: avgTemp,
      });
      
      if (historyData.length === 0) {
        setHistoryData(generateMockHistoryData(24));
      }
      
      setLastUpdate(new Date());
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch realtime data:', error);
    }
  }, [historyData.length]);

  // 初始加载和定时刷新
  useEffect(() => {
    fetchData();
    
    const interval = setInterval(fetchData, refreshInterval);
    
    return () => clearInterval(interval);
  }, [fetchData, refreshInterval]);

  return {
    groups,
    controlStatus,
    systemOverview,
    historyData,
    loading,
    lastUpdate,
    refetch: fetchData,
  };
}

// 格式化运行时间
export function formatDuration(seconds) {
  if (seconds < 60) {
    return `${seconds}秒`;
  } else if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}分钟`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${hours}小时${mins}分钟`;
  }
}

// 获取状态颜色
export function getStatusColor(status) {
  switch (status) {
    case 'normal':
    case 'online':
      return 'bg-green-500';
    case 'warning':
      return 'bg-yellow-500';
    case 'alarm':
      return 'bg-red-500';
    case 'offline':
      return 'bg-slate-400';
    default:
      return 'bg-slate-400';
  }
}

// 获取状态文本
export function getStatusText(status) {
  switch (status) {
    case 'normal':
      return '正常';
    case 'warning':
      return '警告';
    case 'alarm':
      return '告警';
    case 'offline':
      return '离线';
    case 'online':
      return '在线';
    default:
      return '未知';
  }
}
