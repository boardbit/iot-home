# Story 4.4: 历史数据查询

Status: done

---

## Story

**作为** 系统管理员  
**我希望** 查询历史温度数据  
**以便** 分析管道温度变化趋势

---

## Acceptance Criteria

基于 Epic 4 Story 4.4 的验收标准:

1. **时间范围筛选**
   - [ ] 支持快速选择（最近1小时/24小时/7天/30天）
   - [ ] 支持自定义时间范围（日期时间选择器）
   - [ ] 最大查询范围限制（如90天）

2. **传感器筛选**
   - [ ] 按设备筛选
   - [ ] 按传感器组筛选
   - [ ] 按单个传感器筛选
   - [ ] 支持多选

3. **数据可视化**
   - [ ] 温度趋势折线图
   - [ ] 支持缩放和平移
   - [ ] 显示最高/最低/平均温度
   - [ ] 多条曲线对比

4. **数据导出**
   - [ ] 导出为 CSV 格式
   - [ ] 导出为 Excel 格式
   - [ ] 导出当前查询结果
   - [ ] 显示导出进度

5. **统计信息**
   - [ ] 显示查询范围内的统计数据
   - [ ] 最高温度、最低温度、平均温度
   - [ ] 标准差、温度变化率
   - [ ] 告警次数统计

---

## Tasks / Subtasks

### Task 1: 历史数据查询页面

- [ ] 创建历史数据页面 `app/history/page.tsx`
  ```typescript
  'use client';

  import { useState } from 'react';
  import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
  import { Button } from '@/components/ui/button';
  import { DateRangePicker } from '@/components/history/DateRangePicker';
  import { SensorSelector } from '@/components/history/SensorSelector';
  import { TemperatureChart } from '@/components/history/TemperatureChart';
  import { StatisticsPanel } from '@/components/history/StatisticsPanel';
  import { DataExport } from '@/components/history/DataExport';
  import { useDeviceStore } from '@/stores/deviceStore';

  export default function HistoryPage() {
    const { devices } = useDeviceStore();
    const [dateRange, setDateRange] = useState({
      start: new Date(Date.now() - 24 * 60 * 60 * 1000),
      end: new Date(),
    });
    const [selectedSensors, setSelectedSensors] = useState<string[]>([]);
    const [data, setData] = useState<any[]>([]);

    const handleQuery = async () => {
      // 调用 API 查询历史数据
      const response = await fetch(
        `/api/v1/history?start=${dateRange.start.toISOString()}&end=${dateRange.end.toISOString()}&sensors=${selectedSensors.join(',')}`
      );
      const result = await response.json();
      setData(result.data);
    };

    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">历史数据查询</h1>

        {/* 筛选条件 */}
        <Card>
          <CardHeader>
            <CardTitle>查询条件</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <DateRangePicker value={dateRange} onChange={setDateRange} />
            <SensorSelector
              devices={devices}
              value={selectedSensors}
              onChange={setSelectedSensors}
            />
            <div className="flex gap-2">
              <Button onClick={handleQuery}>查询数据</Button>
              <DataExport data={data} dateRange={dateRange} />
            </div>
          </CardContent>
        </Card>

        {/* 统计信息 */}
        <StatisticsPanel data={data} />

        {/* 趋势图 */}
        <Card>
          <CardHeader>
            <CardTitle>温度趋势</CardTitle>
          </CardHeader>
          <CardContent>
            <TemperatureChart data={data} />
          </CardContent>
        </Card>
      </div>
    );
  }
  ```

### Task 2: 日期范围选择器

- [ ] 创建日期范围组件 `components/history/DateRangePicker.tsx`
  ```typescript
  'use client';

  import { Button } from '@/components/ui/button';
  import { Calendar } from '@/components/ui/calendar';
  import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
  import { cn } from '@/lib/utils';
  import { format } from 'date-fns';
  import { zhCN } from 'date-fns/locale';
  import { Calendar as CalendarIcon } from 'lucide-react';

  interface DateRangePickerProps {
    value: { start: Date; end: Date };
    onChange: (range: { start: Date; end: Date }) => void;
  }

  const quickRanges = [
    { label: '最近1小时', hours: 1 },
    { label: '最近24小时', hours: 24 },
    { label: '最近7天', days: 7 },
    { label: '最近30天', days: 30 },
  ];

  export function DateRangePicker({ value, onChange }: DateRangePickerProps) {
    const handleQuickSelect = (range: { hours?: number; days?: number }) => {
      const end = new Date();
      const start = new Date();
      if (range.hours) {
        start.setHours(start.getHours() - range.hours);
      } else if (range.days) {
        start.setDate(start.getDate() - range.days);
      }
      onChange({ start, end });
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {quickRanges.map((range) => (
            <Button
              key={range.label}
              variant="outline"
              size="sm"
              onClick={() => handleQuickSelect(range)}
            >
              {range.label}
            </Button>
          ))}
        </div>

        <div className="flex gap-4 items-center">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  'w-[280px] justify-start text-left font-normal',
                  !value.start && 'text-muted-foreground'
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {value.start ? (
                  format(value.start, 'yyyy-MM-dd HH:mm', { locale: zhCN })
                ) : (
                  <span>选择开始时间</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={value.start}
                onSelect={(date) =>
                  date && onChange({ ...value, start: date })
                }
                locale={zhCN}
              />
            </PopoverContent>
          </Popover>

          <span>至</span>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  'w-[280px] justify-start text-left font-normal',
                  !value.end && 'text-muted-foreground'
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {value.end ? (
                  format(value.end, 'yyyy-MM-dd HH:mm', { locale: zhCN })
                ) : (
                  <span>选择结束时间</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={value.end}
                onSelect={(date) =>
                  date && onChange({ ...value, end: date })
                }
                locale={zhCN}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>
    );
  }
  ```

### Task 3: 温度趋势图表

- [ ] 创建图表组件 `components/history/TemperatureChart.tsx`
  ```typescript
  'use client';

  import { useEffect, useRef } from 'react';
  import * as echarts from 'echarts';

  interface TemperatureChartProps {
    data: any[];
  }

  export function TemperatureChart({ data }: TemperatureChartProps) {
    const chartRef = useRef<HTMLDivElement>(null);
    const chartInstance = useRef<echarts.ECharts | null>(null);

    useEffect(() => {
      if (!chartRef.current) return;

      chartInstance.current = echarts.init(chartRef.current);

      const option = {
        tooltip: {
          trigger: 'axis',
          formatter: (params: any[]) => {
            const time = new Date(params[0].value[0]).toLocaleString();
            const lines = params.map(
              (p) => `${p.seriesName}: ${p.value[1].toFixed(1)}°C`
            );
            return [time, ...lines].join('<br>');
          },
        },
        legend: {
          data: [...new Set(data.map((d) => d.sensorName))],
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '15%',
          containLabel: true,
        },
        toolbox: {
          feature: {
            dataZoom: { yAxisIndex: 'none' },
            restore: {},
            saveAsImage: {},
          },
        },
        dataZoom: [
          { type: 'inside', start: 0, end: 100 },
          { start: 0, end: 100 },
        ],
        xAxis: {
          type: 'time',
          boundaryGap: false,
        },
        yAxis: {
          type: 'value',
          name: '温度 (°C)',
          axisLabel: {
            formatter: '{value} °C',
          },
        },
        series: groupDataBySensor(data).map((sensorData) => ({
          name: sensorData.name,
          type: 'line',
          smooth: true,
          symbol: 'none',
          data: sensorData.data.map((d) => [d.timestamp, d.temperature]),
          markPoint: {
            data: [
              { type: 'max', name: '最高' },
              { type: 'min', name: '最低' },
            ],
          },
        })),
      };

      chartInstance.current.setOption(option);

      const handleResize = () => chartInstance.current?.resize();
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        chartInstance.current?.dispose();
      };
    }, [data]);

    return <div ref={chartRef} className="h-[400px] w-full" />;
  }

  function groupDataBySensor(data: any[]) {
    const groups: Record<string, any[]> = {};
    data.forEach((item) => {
      const key = item.sensorName || `${item.deviceId}-${item.groupId}-${item.sensorId}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });
    return Object.entries(groups).map(([name, data]) => ({ name, data }));
  }
  ```

### Task 4: 数据导出功能

- [ ] 创建导出组件 `components/history/DataExport.tsx`
  ```typescript
  'use client';

  import { useState } from 'react';
  import { Button } from '@/components/ui/button';
  import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
  } from '@/components/ui/dropdown-menu';
  import { Download, FileSpreadsheet, FileText } from 'lucide-react';

  interface DataExportProps {
    data: any[];
    dateRange: { start: Date; end: Date };
  }

  export function DataExport({ data, dateRange }: DataExportProps) {
    const [exporting, setExporting] = useState(false);

    const exportToCSV = () => {
      setExporting(true);

      // CSV 表头
      const headers = ['时间', '设备ID', '传感器组', '传感器ID', '温度(°C)', '电量(%)'];
      
      // CSV 数据行
      const rows = data.map((item) => [
        new Date(item.timestamp).toLocaleString(),
        item.deviceId,
        item.groupId,
        item.sensorId,
        item.temperature.toFixed(2),
        item.battery,
      ]);

      // 合并为 CSV 内容
      const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');

      // 下载文件
      const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `温度数据_${dateRange.start.toISOString().split('T')[0]}.csv`;
      link.click();

      setExporting(false);
    };

    const exportToExcel = () => {
      // 使用 SheetJS 库导出 Excel
      // npm install xlsx
      setExporting(true);
      
      import('xlsx').then((XLSX) => {
        const worksheet = XLSX.utils.json_to_sheet(
          data.map((item) => ({
            时间: new Date(item.timestamp).toLocaleString(),
            设备ID: item.deviceId,
            传感器组: item.groupId,
            传感器ID: item.sensorId,
            温度: item.temperature,
            电量: item.battery,
          }))
        );

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, '温度数据');
        XLSX.writeFile(workbook, `温度数据_${dateRange.start.toISOString().split('T')[0]}.xlsx`);

        setExporting(false);
      });
    };

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" disabled={exporting || data.length === 0}>
            <Download className="mr-2 h-4 w-4" />
            {exporting ? '导出中...' : '导出数据'}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onClick={exportToCSV}>
            <FileText className="mr-2 h-4 w-4" />
            导出为 CSV
          </DropdownMenuItem>
          <DropdownMenuItem onClick={exportToExcel}>
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            导出为 Excel
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
  ```

---

## Dev Notes

### 前置 Story 依赖

**Story 4.1: Web前端框架搭建**
- ✅ Next.js 14 + TypeScript
- ✅ Radix UI 组件库
- ✅ ECharts 图表库

**Story 3.4: 温度数据服务**
- ✅ 历史数据查询 API
- ✅ InfluxDB 数据读取

### API 集成

```typescript
// 历史数据查询
GET /api/v1/history?start={ISO8601}&end={ISO8601}&deviceId={id}&groupId={id}

// 响应格式
{
  code: 200,
  data: [
    {
      timestamp: '2026-02-27T10:00:00Z',
      deviceId: 'TH001',
      groupId: 1,
      sensorId: 1,
      temperature: 25.5,
      battery: 85
    }
  ]
}
```

### References

- **[Source: _bmad-output/planning-artifacts/epics-and-stories.md#Epic-4-Story-4.4]**
- **[Source: _bmad-output/planning-artifacts/ux-design-specification.md]**

---

**Story 状态:** ready-for-dev

**创建时间:** 2026-02-27
