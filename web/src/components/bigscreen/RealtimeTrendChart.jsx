import { useEffect, useRef, useState } from 'react';
import { NeonCard } from './NeonCard';
import * as echarts from 'echarts';

// 生成模拟历史数据
function generateMockHistoryData() {
  const now = new Date();
  const sensors = [
    { id: 1, name: '传感器组 A', color: '#3b82f6' },
    { id: 2, name: '传感器组 B', color: '#22c55e' },
    { id: 3, name: '传感器组 C', color: '#f59e0b' },
    { id: 4, name: '传感器组 D', color: '#ef4444' },
  ];

  return sensors.map((sensor) => {
    const data = [];
    for (let i = 0; i < 60; i++) {
      const timestamp = new Date(now.getTime() - (60 - i) * 60000);
      const baseTemp = 22 + sensor.id * 0.5;
      const variation = Math.sin(i / 10) * 3 + (Math.random() - 0.5) * 2;
      data.push({
        timestamp,
        value: baseTemp + variation,
      });
    }
    return { ...sensor, data };
  });
}

export function RealtimeTrendChart() {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);
  const [sensorData, setSensorData] = useState(generateMockHistoryData);

  // 初始化图表 - 只执行一次
  useEffect(() => {
    if (!chartRef.current) return;

    // 延迟初始化确保容器有尺寸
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
          formatter: (params) => {
            const time = new Date(params[0].axisValue).toLocaleTimeString();
            let html = `<div style="font-weight:bold;margin-bottom:4px;">${time}</div>`;
            params.forEach((p) => {
              html += `<div style="display:flex;align-items:center;gap:4px;">
                <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${p.color};"></span>
                <span>${p.seriesName}: ${p.value[1].toFixed(1)}°C</span>
              </div>`;
            });
            return html;
          },
        },
        legend: {
          data: ['传感器组 A', '传感器组 B', '传感器组 C', '传感器组 D'],
          top: 0,
          textStyle: { color: '#94a3b8', fontSize: 10 },
          itemWidth: 12,
          itemHeight: 8,
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          top: '12%',
          containLabel: true,
        },
        xAxis: {
          type: 'time',
          boundaryGap: false,
          axisLine: { lineStyle: { color: '#334155' } },
          axisLabel: {
            color: '#64748b',
            formatter: '{HH}:{mm}',
          },
          splitLine: { show: false },
        },
        yAxis: {
          type: 'value',
          axisLine: { lineStyle: { color: '#334155' } },
          axisLabel: { color: '#64748b' },
          splitLine: { lineStyle: { color: '#1e293b' } },
          min: 15,
          max: 35,
        },
        series: [
          {
            name: '传感器组 A',
            type: 'line',
            smooth: true,
            symbol: 'none',
            lineStyle: { width: 2 },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#3b82f640' },
                { offset: 1, color: '#3b82f600' },
              ]),
            },
            data: [],
          },
          {
            name: '传感器组 B',
            type: 'line',
            smooth: true,
            symbol: 'none',
            lineStyle: { width: 2 },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#22c55e40' },
                { offset: 1, color: '#22c55e00' },
              ]),
            },
            data: [],
          },
          {
            name: '传感器组 C',
            type: 'line',
            smooth: true,
            symbol: 'none',
            lineStyle: { width: 2 },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#f59e0b40' },
                { offset: 1, color: '#f59e0b00' },
              ]),
            },
            data: [],
          },
          {
            name: '传感器组 D',
            type: 'line',
            smooth: true,
            symbol: 'none',
            lineStyle: { width: 2 },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#ef444440' },
                { offset: 1, color: '#ef444400' },
              ]),
            },
            data: [],
          },
        ],
        animation: true,
        animationDuration: 300,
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

  // 更新图表数据
  useEffect(() => {
    if (chartInstance.current) {
      chartInstance.current.setOption({
        series: [
          { data: sensorData[0].data.map((d) => [d.timestamp, d.value]) },
          { data: sensorData[1].data.map((d) => [d.timestamp, d.value]) },
          { data: sensorData[2].data.map((d) => [d.timestamp, d.value]) },
          { data: sensorData[3].data.map((d) => [d.timestamp, d.value]) },
        ],
      });
    }
  }, [sensorData]);

  // 模拟实时数据更新
  useEffect(() => {
    const interval = setInterval(() => {
      setSensorData((prev) =>
        prev.map((sensor) => {
          const lastData = [...sensor.data];
          const lastValue = lastData[lastData.length - 1].value;
          const newValue = lastValue + (Math.random() - 0.5) * 0.5;

          lastData.shift();
          lastData.push({
            timestamp: new Date(),
            value: Math.max(15, Math.min(35, newValue)),
          });

          return { ...sensor, data: lastData };
        })
      );
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-full flex flex-col">
      <NeonCard color="cyan" glowIntensity="medium" className="flex-1 p-4">
        <div ref={chartRef} className="w-full h-full min-h-[300px]" />
      </NeonCard>
    </div>
  );
}
