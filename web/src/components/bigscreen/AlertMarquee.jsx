import { useState, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

// 模拟告警数据
const mockAlerts = [
  { id: '1', timestamp: '14:32:15', device: '传感器组A', channel: '通道1', type: 'critical', message: '温度过低', value: '16.2°C' },
  { id: '2', timestamp: '14:28:42', device: '传感器组B', channel: '通道3', type: 'warning', message: '温度偏高', value: '28.5°C' },
  { id: '3', timestamp: '14:25:08', device: '传感器组C', channel: '通道2', type: 'info', message: '设备离线', value: '' },
  { id: '4', timestamp: '14:20:33', device: '传感器组D', channel: '通道4', type: 'critical', message: '电池电量低', value: '15%' },
  { id: '5', timestamp: '14:15:56', device: '传感器组A', channel: '通道2', type: 'warning', message: '信号弱', value: '-85dBm' },
];

const typeColors = {
  critical: 'text-red-400',
  warning: 'text-orange-400',
  info: 'text-yellow-400',
};

const typeIcons = {
  critical: '🔴',
  warning: '🟠',
  info: '🟡',
};

export function AlertMarquee() {
  const [alerts] = useState(mockAlerts);
  const marqueeRef = useRef(null);

  // 复制一份数据实现无缝滚动
  const duplicatedAlerts = [...alerts, ...alerts];

  return (
    <div className="w-full h-full bg-red-900/20 border-y border-red-500/30 flex items-center overflow-hidden relative">
      {/* 左侧告警图标 */}
      <div className="flex-shrink-0 px-4 flex items-center gap-2 bg-gradient-to-r from-slate-900 to-transparent z-10 h-full">
        <AlertTriangle className="w-5 h-5 text-red-400 animate-pulse" />
        <span className="text-red-400 font-bold text-sm">最新告警</span>
      </div>

      {/* 跑马灯内容 */}
      <div className="flex-1 overflow-hidden">
        <div
          ref={marqueeRef}
          className="flex items-center whitespace-nowrap animate-marquee"
          style={{
            animation: 'marquee 30s linear infinite',
          }}
        >
          {duplicatedAlerts.map((alert, index) => (
            <div
              key={`${alert.id}-${index}`}
              className="flex items-center gap-2 mx-8"
            >
              <span className={cn('text-lg', typeColors[alert.type])}>
                {typeIcons[alert.type]}
              </span>
              <span className="text-slate-300 font-mono text-sm">[{alert.timestamp}]</span>
              <span className="text-slate-200">{alert.device}-{alert.channel}</span>
              <span className={cn('font-bold', typeColors[alert.type])}>
                {alert.message}
              </span>
              {alert.value && (
                <span className="text-cyan-400 font-mono">{alert.value}</span>
              )}
              <span className="text-slate-600 mx-4">|</span>
            </div>
          ))}
        </div>
      </div>

      {/* 右侧渐变遮罩 */}
      <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-slate-900 to-transparent pointer-events-none" />

      <style>{`
        @keyframes marquee {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .animate-marquee {
          display;
          width: fit-content;
        }
      `}</style>
    </div>
  );
}
