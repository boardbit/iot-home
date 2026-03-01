import { useEffect, useRef, useMemo } from 'react';
import * as echarts from 'echarts';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

// 传感器颜色映射
const sensorColors = [
  '#3b82f6', // blue-500
  '#22c55e', // green-500
  '#f59e0b', // amber-500
  '#ef4444', // red-500
  '#8b5cf6', // violet-500
  '#06b6d4', // cyan-500
  '#f97316', // orange-500
  '#ec4899', // pink-500
  '#84cc16', // lime-500
  '#14b8a6', // teal-500
  '#a855f7', // purple-500
  '#f43f5e', // rose-500
  '#0ea5e9', // sky-500
  '#10b981', // emerald-500
  '#d946ef', // fuchsia-500
  '#6366f1', // indigo-500
];

export function HistoryChart({ data, height = 400 }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  // 按传感器分组数据
  const groupedData = useMemo(() => {
    const groups = {};
    data.forEach((item) => {
      if (!groups[item.sensorId]) {
        groups[item.sensorId] = [];
      }
      groups[item.sensorId].push(item);
    });
    return groups;
  }, [data]);

  // 计算统计信息
  const statistics = useMemo(() => {
    const allTemps = data.map((d) => d.temperature);
    if (allTemps.length === 0) return null;

    const max = Math.max(...allTemps);
    const min = Math.min(...allTemps);
    const avg = allTemps.reduce((a, b) => a + b, 0) / allTemps.length;
    const variance =
      allTemps.reduce((sum, t) => sum + Math.pow(t - avg, 2), 0) / allTemps.length;
    const stdDev = Math.sqrt(variance);

    return { max, min, avg, stdDev };
  }, [data]);

  useEffect(() => {
    if (!chartRef.current) return;

    // 初始化图表
    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current);
    }

    const handleResize = () => {
      chartInstance.current?.resize();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    if (!chartInstance.current) return;

    const sensorIds = Object.keys(groupedData);
    
    // 构建系列数据
    const series = sensorIds.map((sensorId, index) => {
      const sensorData = groupedData[sensorId];
      const color = sensorColors[index % sensorColors.length];

      return {
        name: sensorData[0]?.sensorName || sensorId,
        type: 'line',
        smooth: true,
        symbol: 'none',
        sampling: 'lttb',
        itemStyle: { color },
        lineStyle: { width: 2 },
        emphasis: {
          focus: 'series',
        },
        data: sensorData
          .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
          .map((d) => [d.timestamp, d.temperature]),
        // 标记最高最低
        markPoint: {
          data: [
            { type: 'max', name: '最高', symbolSize: 40 },
            { type: 'min', name: '最低', symbolSize: 40 },
          ],
          label: {
            fontSize: 10,
            formatter: '{c}°C',
          },
        },
        // 平均线
        markLine: {
          data: [{ type: 'average', name: '平均' }],
          label: {
            position: 'end',
            formatter: '平均: {c}°C',
          },
        },
      };
    });

    const option = {
      color: sensorColors,
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: '#e2e8f0',
        borderWidth: 1,
        textStyle: { color: '#1e293b' },
        formatter: (params) => {
          const items = params;
          if (!Array.isArray(items) || items.length === 0) return '';
          
          const time = format(new Date(items[0].axisValue), 'yyyy-MM-dd HH:mm:ss', { locale: zhCN });
          const lines = items.map((p) => {
            const marker = `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${p.color};margin-right:4px;"></span>`;
            return `<div style="margin:4px 0;">${marker}${p.seriesName}: <strong>${p.value[1].toFixed(1)}°C</strong></div>`;
          });
          return `<div style="font-weight:bold;margin-bottom:4px;">${time}</div>${lines.join('')}`;
        },
      },
      legend: {
        type: 'scroll',
        bottom: 0,
        textStyle: { color: '#64748b' },
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '15%',
        top: '10%',
        containLabel: true,
      },
      toolbox: {
        feature: {
          dataZoom: {},
          restore: {},
          saveAsImage: {},
        },
      },
      dataZoom: [
        {
          type: 'inside',
          start: 0,
          end: 100,
        },
        {
          type: 'slider',
          start: 0,
          end: 100,
          height: 20,
          bottom: 35,
          handleSize: '80%',
          showDetail: false,
        },
      ],
      xAxis: {
        type: 'time',
        axisLine: { lineStyle: { color: '#e2e8f0' } },
        axisLabel: {
          color: '#64748b',
          formatter: (value) => {
            return format(new Date(value), 'MM-dd HH:mm', { locale: zhCN });
          },
        },
        splitLine: { show: false },
      },
      yAxis: {
        type: 'value',
        min: (value) => Math.floor(value.min - 1),
        max: (value) => Math.ceil(value.max + 1),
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

    chartInstance.current.setOption(option, true);
  }, [groupedData]);

  return (
    <div className="relative">
      <div ref={chartRef} style={{ height: `${height}px`, width: '100%' }} />
      
      {/* 统计信息浮层 */}
      {statistics && (
        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-lg shadow-sm border px-4 py-2 text-sm">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            <span className="text-slate-500">最高:</span>
            <span className="text-red-600 font-medium">{statistics.max.toFixed(1)}°C</span>
            <span className="text-slate-500">最低:</span>
            <span className="text-blue-600 font-medium">{statistics.min.toFixed(1)}°C</span>
            <span className="text-slate-500">平均:</span>
            <span className="text-slate-700 font-medium">{statistics.avg.toFixed(1)}°C</span>
            <span className="text-slate-500">标准差:</span>
            <span className="text-slate-700 font-medium">{statistics.stdDev.toFixed(2)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
