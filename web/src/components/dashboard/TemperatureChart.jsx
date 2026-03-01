import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

export function TemperatureChart({ data, height = 320 }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    if (!chartRef.current) return;

    // 初始化图表
    chartInstance.current = echarts.init(chartRef.current);

    // 响应式调整
    const handleResize = () => {
      chartInstance.current?.resize();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chartInstance.current?.dispose();
    };
  }, []);

  useEffect(() => {
    if (!chartInstance.current || data.length === 0) return;

    // 按组整理数据
    const groupData = new Map();
    data.forEach(point => {
      if (!groupData.has(point.groupId)) {
        groupData.set(point.groupId, []);
      }
      groupData.get(point.groupId).push(point);
    });

    // 生成系列
    const colors = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444'];
    const groupNames = ['传感器组 A', '传感器组 B', '传感器组 C', '传感器组 D'];
    
    const series = Array.from(groupData.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([groupId, points]) => ({
        name: groupNames[groupId - 1] || `组 ${groupId}`,
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { width: 2 },
        data: points
          .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
          .map(p => [p.timestamp, p.value.toFixed(1)]),
      }));

    const option = {
      color: colors,
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          const data = params;
          if (!Array.isArray(data) || data.length === 0) return '';
          const time = data[0].axisValue;
          const lines = data.map(p => {
            const marker = `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${p.color};margin-right:5px;"></span>`;
            return `<div style="margin:4px 0;">${marker}${p.seriesName}: <strong>${p.value[1]}°C</strong></div>`;
          });
          return `<div style="font-weight:bold;margin-bottom:4px;">${time}</div>${lines.join('')}`;
        },
      },
      legend: {
        data: groupNames.slice(0, series.length),
        bottom: 0,
        textStyle: { color: '#64748b' },
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '10%',
        top: '10%',
        containLabel: true,
      },
      xAxis: {
        type: 'time',
        axisLine: { lineStyle: { color: '#e2e8f0' } },
        axisLabel: {
          color: '#64748b',
          fontSize: 11,
          formatter: '{HH}:{mm}',
        },
        splitLine: { show: false },
      },
      yAxis: {
        type: 'value',
        min: (value) => Math.floor(value.min - 2),
        max: (value) => Math.ceil(value.max + 2),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: '#64748b',
          fontSize: 11,
          formatter: '{value}°C',
        },
        splitLine: {
          lineStyle: { color: '#f1f5f9', type: 'dashed' },
        },
      },
      series: series,
      animation: true,
      animationDuration: 300,
    };

    chartInstance.current.setOption(option);
  }, [data]);

  return (
    <div 
      ref={chartRef} 
      style={{ height: `${height}px`, width: '100%' }}
      className="w-full"
    />
  );
}
