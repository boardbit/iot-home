import { useEffect, useState, useRef } from 'react';
import { NeonCard } from './NeonCard';
import { Monitor, AlertTriangle, Clock, Thermometer } from 'lucide-react';
import { cn } from '@/lib/utils';

// 模拟数据生成
function generateMockStats() {
  return {
    onlineDevices: Math.floor(Math.random() * 3) + 14,
    totalDevices: 16,
    alarmCount: Math.floor(Math.random() * 5),
    criticalAlarms: Math.floor(Math.random() * 2),
    warningAlarms: Math.floor(Math.random() * 3),
    uptime: 86400 * 3 + Math.floor(Math.random() * 3600),
    avgTemp: 20 + Math.random() * 8,
    maxTemp: 26 + Math.random() * 4,
    minTemp: 16 + Math.random() * 4,
  };
}

// 数字动画组件
function AnimatedNumber({ value, decimals = 0, suffix = '' }) {
  const [displayValue, setDisplayValue] = useState(value);
  const animationRef = useRef(null);
  const targetValueRef = useRef(value);

  useEffect(() => {
    targetValueRef.current = value;
    const startValue = displayValue;
    const startTime = Date.now();
    const duration = 800; // 800ms 动画

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // 缓动函数 easeOutQuart
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const currentValue = startValue + (targetValueRef.current - startValue) * easeOutQuart;

      setDisplayValue(currentValue);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    // 取消之前的动画
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [value]);

  return (
    <span className="font-mono">
      {displayValue.toFixed(decimals)}{suffix}
    </span>
  );
}

// 格式化运行时间
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (days > 0) return `${days}天${hours}小时`;
  if (hours > 0) return `${hours}小时${minutes}分`;
  return `${minutes}分钟`;
}

export function SystemOverview({ stats: initialStats }) {
  const [stats, setStats] = useState(initialStats || generateMockStats());

  // 模拟数据刷新
  useEffect(() => {
    const interval = setInterval(() => {
      setStats(generateMockStats());
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const statItems = [
    {
      icon: <Monitor className="w-5 h-5" />,
      label: '在线设备',
      value: stats.onlineDevices,
      total: stats.totalDevices,
      color: 'green',
      suffix: `/${stats.totalDevices}`,
      decimals: 0,
    },
    {
      icon: <AlertTriangle className="w-5 h-5" />,
      label: '当前告警',
      value: stats.alarmCount,
      color: 'orange',
      subtext: stats.criticalAlarms > 0 ? `${stats.criticalAlarms}严重` : undefined,
      decimals: 0,
    },
    {
      icon: <Clock className="w-5 h-5" />,
      label: '运行时长',
      value: stats.uptime,
      color: 'cyan',
      isTime: true,
      decimals: 0,
    },
    {
      icon: <Thermometer className="w-5 h-5" />,
      label: '平均温度',
      value: stats.avgTemp,
      color: 'blue',
      suffix: '°C',
      decimals: 1,
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-4 h-full">
      {statItems.map((item, index) => (
        <NeonCard
          key={index}
          color={item.color}
          glowIntensity="medium"
          className="h-full relative"
        >
          {/* 内部容器，负责布局和padding */}
          <div className="absolute inset-4 flex flex-col">
            {/* 左上角：Icon + Title */}
            <div className="flex items-center gap-2">
              <div className={cn({
                'text-green-400': item.color === 'green',
                'text-red-400': item.color === 'red',
                'text-cyan-400': item.color === 'cyan',
                'text-blue-400': item.color === 'blue',
              })}>
                {item.icon}
              </div>
              <span className="text-slate-300 text-sm font-medium">{item.label}</span>
            </div>

            {/* 中间：数字（横向纵向都居中） */}
            <div className="flex-1 flex items-center justify-center">
              <div className="text-4xl font-bold text-white">
                {item.isTime ? (
                  <span className="font-mono text-2xl">{formatUptime(item.value)}</span>
                ) : (
                  <AnimatedNumber value={item.value} decimals={item.decimals} suffix={item.suffix || ''} />
                )}
              </div>
            </div>

            {/* 告警严重提示（如果有） */}
            {item.subtext && (
              <div className="absolute bottom-0 right-0 text-red-400 text-xs animate-pulse">
                {item.subtext}
              </div>
            )}
          </div>
        </NeonCard>
      ))}
    </div>
  );
}
