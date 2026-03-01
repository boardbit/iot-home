import { useEffect, useRef } from 'react';
import { NeonCard } from './NeonCard';
import * as echarts from 'echarts';

// 模拟数据
const deviceStatusData = [
  { name: '在线', value: 12, color: '#22c55e' },
  { name: '告警', value: 2, color: '#ef4444' },
  { name: '离线', value: 1, color: '#64748b' },
];

const alarmTypeData = [
  { name: '温度过低', value: 8, color: '#3b82f6' },
  { name: '温度过高', value: 5, color: '#f59e0b' },
  { name: '设备离线', value: 3, color: '#64748b' },
  { name: '电量不足', value: 2, color: '#8b5cf6' },
];

function DeviceStatusPie() {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    if (!chartRef.current) return;

    const timer = setTimeout(() => {
      if (!chartRef.current) return;

      chartInstance.current = echarts.init(chartRef.current);

      const option = {
        backgroundColor: 'transparent',
        title: { show: false },
        tooltip: {
          trigger: 'item',
          formatter: '{b}: {c} ({d}%)',
        },
        legend: {
          orient: 'vertical',
          right: '5%',
          top: 'center',
          textStyle: { color: '#94a3b8', fontSize: 10 },
        },
        series: [
          {
            type: 'pie',
            radius: ['35%', '60%'],
            center: ['40%', '50%'],
            avoidLabelOverlap: false,
            itemStyle: {
              borderRadius: 4,
              borderColor: '#0f172a',
              borderWidth: 2,
            },
            label: { show: false },
            emphasis: {
              label: {
                show: true,
                fontSize: 12,
                fontWeight: 'bold',
                color: '#e2e8f0',
              },
            },
            labelLine: { show: false },
            data: deviceStatusData.map((d) => ({
              name: d.name,
              value: d.value,
              itemStyle: { color: d.color },
            })),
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
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  return <div ref={chartRef} style={{ width: '100%', height: '100%' }} />;
}

function AlarmTypeBar() {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    if (!chartRef.current) return;

    const timer = setTimeout(() => {
      if (!chartRef.current) return;

      chartInstance.current = echarts.init(chartRef.current);

      const option = {
        backgroundColor: 'transparent',
        title: { show: false },
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          borderColor: '#06b6d4',
          borderWidth: 1,
          textStyle: { color: '#e2e8f0' },
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          top: '3%',
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          data: alarmTypeData.map((d) => d.name),
          axisLine: { lineStyle: { color: '#334155' } },
          axisLabel: { color: '#64748b', fontSize: 10 },
        },
        yAxis: {
          type: 'value',
          axisLine: { lineStyle: { color: '#334155' } },
          axisLabel: { color: '#64748b' },
          splitLine: { lineStyle: { color: '#1e293b' } },
        },
        series: [
          {
            type: 'bar',
            barWidth: '60%',
            data: alarmTypeData.map((d) => ({
              value: d.value,
              itemStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: d.color },
                  { offset: 1, color: d.color + '40' },
                ]),
                borderRadius: [3, 3, 0, 0],
              },
            })),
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
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  return <div ref={chartRef} style={{ width: '100%', height: '100%' }} />;
}

export function DeviceDistribution() {
  return (
    <div className="h-full flex flex-col gap-2">
      <h3 className="text-cyan-400 text-base font-bold flex items-center gap-2 flex-shrink-0">
        <span className="w-1 h-5 bg-cyan-400 rounded" />
        设备分布
      </h3>

      <NeonCard color="purple" glowIntensity="low" className="flex-1 p-2 min-h-[150px]">
        <DeviceStatusPie />
      </NeonCard>

      <NeonCard color="orange" glowIntensity="low" className="flex-1 p-2 min-h-[150px]">
        <AlarmTypeBar />
      </NeonCard>
    </div>
  );
}
