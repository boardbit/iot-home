import { useState, useCallback, useEffect } from 'react';

// 默认设置
const defaultSettings = {
  thresholds: {
    ch3Alarm: 18,
    ch4Start: 20,
    ch4Stop: 30,
    ch5Trigger1: 22,
    ch5Trigger2: 25,
    ch5Trigger3: 28,
    ch6Enable: 25,
  },
  notifications: {
    email: {
      enabled: false,
      smtpServer: '',
      smtpPort: 587,
      username: '',
      password: '',
      recipients: [],
    },
    webhook: {
      enabled: false,
      url: '',
      secret: '',
    },
    sms: {
      enabled: false,
      provider: '',
      apiKey: '',
      phoneNumbers: [],
    },
  },
  system: {
    dataRetentionDays: 90,
    alarmCheckInterval: 30,
    temperatureUnit: 'celsius',
    language: 'zh-CN',
    timezone: 'Asia/Shanghai',
  },
};

// 模拟操作日志数据
function generateMockLogs(count = 50) {
  const actions = [
    { action: '登录系统', target: '系统' },
    { action: '修改阈值', target: '设备 TH001' },
    { action: '确认告警', target: '告警 ALM-001' },
    { action: '导出数据', target: '历史数据' },
    { action: '更新设置', target: '系统设置' },
    { action: '重启设备', target: '设备 TH002' },
    { action: '添加用户', target: '用户管理' },
    { action: '修改密码', target: '个人设置' },
  ];
  
  const users = ['管理员', '操作员', '维护人员'];
  const ips = ['192.168.1.100', '192.168.1.101', '10.0.0.50'];
  
  const logs = [];
  const now = new Date();
  
  for (let i = 0; i < count; i++) {
    const actionInfo = actions[Math.floor(Math.random() * actions.length)];
    const timestamp = new Date(now.getTime() - Math.random() * 7 * 24 * 60 * 60 * 1000);
    
    logs.push({
      id: `LOG-${Date.now()}-${i}`,
      user: users[Math.floor(Math.random() * users.length)],
      action: actionInfo.action,
      target: actionInfo.target,
      details: `执行${actionInfo.action}操作`,
      ip: ips[Math.floor(Math.random() * ips.length)],
      timestamp,
      status: Math.random() > 0.1 ? 'success' : 'failed',
    });
  }
  
  return logs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
}

// 模拟系统信息
function getMockSystemInfo() {
  return {
    version: '1.4.0',
    buildTime: '2026-02-27T10:00:00Z',
    uptime: 86400 * 3 + 3600 * 5 + 600, // 3天5小时10分钟
    nodeEnv: 'production',
    database: {
      connected: true,
      version: '8.0.32',
      size: '1.2 GB',
    },
    memory: {
      used: 512,
      total: 2048,
      percentage: 25,
    },
    cpu: {
      usage: 15,
      cores: 4,
    },
  };
}

export function useSettings() {
  const [settings, setSettings] = useState(defaultSettings);
  const [logs, setLogs] = useState([]);
  const [systemInfo, setSystemInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 初始加载
  useEffect(() => {
    // 从 localStorage 加载设置
    const savedSettings = localStorage.getItem('systemSettings');
    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings));
      } catch {
        console.error('Failed to parse settings');
      }
    }
    
    setLogs(generateMockLogs());
    setSystemInfo(getMockSystemInfo());
    setLoading(false);
  }, []);

  // 保存设置
  const saveSettings = useCallback(async (newSettings) => {
    setSaving(true);
    
    try {
      // 模拟 API 调用
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // 保存到 localStorage
      localStorage.setItem('systemSettings', JSON.stringify(newSettings));
      setSettings(newSettings);
      
      // 添加操作日志
      const newLog = {
        id: `LOG-${Date.now()}`,
        user: '当前用户',
        action: '更新设置',
        target: '系统设置',
        details: '更新了系统设置',
        ip: '127.0.0.1',
        timestamp: new Date(),
        status: 'success',
      };
      setLogs(prev => [newLog, ...prev]);
      
      return true;
    } catch (error) {
      console.error('Failed to save settings:', error);
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  // 更新阈值
  const updateThresholds = useCallback(async (thresholds) => {
    const newSettings = { ...settings, thresholds };
    return saveSettings(newSettings);
  }, [settings, saveSettings]);

  // 更新通知设置
  const updateNotifications = useCallback(async (notifications) => {
    const newSettings = { ...settings, notifications };
    return saveSettings(newSettings);
  }, [settings, saveSettings]);

  // 更新系统参数
  const updateSystemParams = useCallback(async (system) => {
    const newSettings = { ...settings, system };
    return saveSettings(newSettings);
  }, [settings, saveSettings]);

  // 测试邮件通知
  const testEmailNotification = useCallback(async () => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    return Math.random() > 0.2; // 80% 成功率
  }, []);

  // 测试 Webhook
  const testWebhook = useCallback(async () => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    return Math.random() > 0.2;
  }, []);

  return {
    settings,
    logs,
    systemInfo,
    loading,
    saving,
    saveSettings,
    updateThresholds,
    updateNotifications,
    updateSystemParams,
    testEmailNotification,
    testWebhook,
  };
}

// 格式化运行时间
export function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  
  if (days > 0) {
    return `${days}天${hours}小时${minutes}分钟`;
  } else if (hours > 0) {
    return `${hours}小时${minutes}分钟`;
  } else {
    return `${minutes}分钟`;
  }
}

// 获取操作类型颜色
export function getActionColor(action) {
  if (action.includes('登录')) return 'text-blue-600';
  if (action.includes('修改') || action.includes('更新')) return 'text-orange-600';
  if (action.includes('删除')) return 'text-red-600';
  if (action.includes('添加') || action.includes('创建')) return 'text-green-600';
  if (action.includes('导出')) return 'text-purple-600';
  return 'text-slate-600';
}
