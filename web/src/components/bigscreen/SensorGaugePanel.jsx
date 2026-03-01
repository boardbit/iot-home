import { useEffect, useState, useRef } from 'react';
import { NeonCard } from './NeonCard';
import * as echarts from 'echarts';

// 模拟数据
function generateMockSensors() {
  return [
    {
      id: 1, name: '传感器组 A', temp: 24.5, status: 'online',
      channels: [
        { id: 1, temp: 24.5, status: 'normal' },
        { id: 2, temp: 24.2, status: 'normal' },
        { id: 3, temp: 24.8, status: 'normal' },
        { id: 4, temp: 24.3, status: 'normal' },
      ]
    },
    {
      id: 2, name: '传感器组 B', temp: 26.2, status: 'alarm',
      channels: [
        { id: 1, temp: 26.2, status: 'warning' },
        { id: 2, temp: 25.8, status: 'normal' },
        { id: 3, temp: 26.5, status: 'warning' },
        { id: 4, temp: 25.9, status: 'normal' },
      ]
    },
    {
      id: 3, name: '传感器组 C', temp: 22.1, status: 'online',
      channels: [
        { id: 1, temp: 22.1, status: 'normal' },
        { id: 2, temp: 21.8, status: 'normal' },
        { id: 3, temp: 22.5, status: 'normal' },
        { id: 4, temp: 22.0, status: 'normal' },
      ]
    },
    {
      id: 4, name: '传感器组 D', temp: 23.8, status: 'online',
      channels: [
        { id: 1, temp: 23.8, status: 'normal' },
        { id: 2, temp: 23.5, status: 'normal' },
        { id: 3, temp: 24.2, status: 'normal' },
        { id: 4, temp: 23.6, status: 'normal' },
      ]
    },
  ];
}

function GaugeChart({ sensorId, sensorName, temp, status }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  // 初始化图表 - 只执行一次
  useEffect(() => {
    if (!chartRef.current) return;

    chartInstance.current = echarts.init(chartRef.current);

    const option = {
      series: [
        {
          type: 'gauge',
          startAngle: 180,
          endAngle: 0,
          min: 0,
          max: 50,
          splitNumber: 5,
          radius: '90%',
          center: ['50%', '70%'],
          axisLine: {
            lineStyle: {
              width: 8,
              color: [
                [0.4, '#3b82f6'],
                [0.6, '#22c55e'],
                [0.8, '#f59e0b'],
                [1, '#ef4444'],
              ],
            },
          },
          pointer: {
            itemStyle: { color: '#fff' },
            width: 4,
          },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          title: { show: false },
          detail: {
            valueAnimation: true,
            fontSize: 14,
            color: '#fff',
            offsetCenter: [0, '-10%'],
            formatter: '{value}°C',
          },
          data: [{ value: Number(temp.toFixed(1)), name: sensorName }],
        },
      ],
    };

    chartInstance.current.setOption(option);

    const handleResize = () => chartInstance.current?.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chartInstance.current?.dispose();
      chartInstance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sensorId]); // 只在 sensorId 变化时重新初始化

  // 更新数据
  useEffect(() => {
    if (chartInstance.current) {
      chartInstance.current.setOption({
        series: [{
          data: [{ value: Number(temp.toFixed(1)), name: sensorName }],
          pointer: {
            itemStyle: { color: status === 'alarm' ? '#ef4444' : '#fff' },
          },
          detail: {
            color: status === 'alarm' ? '#ef4444' : '#fff',
          },
        }],
      });
    }
  }, [temp, sensorName, status]);

  return <div ref={chartRef} className="w-full h-full" />;
}

export function SensorGaugePanel() {
  const [sensors, setSensors] = useState(generateMockSensors);

  // 模拟数据刷新
  useEffect(() => {
    const interval = setInterval(() => {
      setSensors(prev => prev.map(s => ({
        ...s,
        temp: s.temp + (Math.random() - 0.5) * 0.5,
        channels: s.channels.map(c => ({
          ...c,
          temp: c.temp + (Math.random() - 0.5) * 0.3,
        })),
      })));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-full flex flex-col gap-2">
      <h3 className="text-cyan-400 text-base font-bold flex items-center gap-2 flex-shrink-0">
        <span className="w-1 h-5 bg-cyan-400 rounded" />
        传感器状态
      </h3>

      <div className="flex-1 flex flex-col gap-2 min-h-0 overflow-hidden">
        {sensors.map((sensor) => (
          <NeonCard
            key={sensor.id}
            color={sensor.status === 'alarm' ? 'red' : 'cyan'}
            glowIntensity={sensor.status === 'alarm' ? 'high' : 'low'}
            className="p-2 flex flex-col min-h-0"
          >
            <div className="flex items-center justify-between mb-1 flex-shrink-0">
              <span className="text-slate-200 text-xs font-bold">{sensor.name}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                sensor.status === 'online' ? 'bg-green-500/20 text-green-400' :
                sensor.status === 'alarm' ? 'bg-red-500/20 text-red-400 animate-pulse' :
                'bg-slate-500/20 text-slate-400'
              }`}>
                {sensor.status === 'online' ? '🟢' :
                 sensor.status === 'alarm' ? '🔴' : '⚫'}
              </span>
            </div>

            <div className="flex-1 min-h-0" style={{ height: '80px' }}>
              <GaugeChart
                sensorId={sensor.id}
                sensorName={sensor.name}
                temp={sensor.temp}
                status={sensor.status}
              />
            </div>

            <div className="grid grid-cols-4 gap-0.5 mt-1 flex-shrink-0">
              {sensor.channels.map((ch) => (
                <div
                  key={ch.id}
                  className={`text-center p-0.5 rounded text-[10px] ${
                    ch.status === 'warning' ? 'bg-orange-500/20 text-orange-400' :
                    'bg-slate-800/50 text-slate-400'
                  }`}
                >
                  <div className="text-[8px] opacity-70">CH{ch.id}</div>
                  <div className="font-mono">{ch.temp.toFixed(1)}°</div>
                </div>
              ))}
            </div>
          </NeonCard>
        ))}
      </div>
    </div>
  );
}
