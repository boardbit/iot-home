import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format, subDays } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Search, Filter, Calendar as CalendarIcon, X, AlertTriangle, AlertCircle, Info, Thermometer, Wifi, Battery } from 'lucide-react';

const statusOptions = [
  { value: 'all', label: '全部状态', color: 'bg-slate-500' },
  { value: 'unconfirmed', label: '未确认', color: 'bg-red-500' },
  { value: 'confirmed', label: '已确认', color: 'bg-orange-500' },
  { value: 'resolved', label: '已解决', color: 'bg-green-500' },
];

const levelOptions = [
  { value: 'all', label: '全部级别', icon: <Filter className="w-4 h-4" />, color: 'text-slate-500' },
  { value: 'critical', label: '严重', icon: <AlertTriangle className="w-4 h-4" />, color: 'text-red-500' },
  { value: 'warning', label: '警告', icon: <AlertCircle className="w-4 h-4" />, color: 'text-orange-500' },
  { value: 'info', label: '提示', icon: <Info className="w-4 h-4" />, color: 'text-blue-500' },
];

const typeOptions = [
  { value: 'all', label: '全部类型', icon: <Filter className="w-4 h-4" /> },
  { value: 'temperature_high', label: '温度过高', icon: <Thermometer className="w-4 h-4" /> },
  { value: 'temperature_low', label: '温度过低', icon: <Thermometer className="w-4 h-4" /> },
  { value: 'device_offline', label: '设备离线', icon: <Wifi className="w-4 h-4" /> },
  { value: 'battery_low', label: '电量不足', icon: <Battery className="w-4 h-4" /> },
];

const quickDateRanges = [
  { label: '今天', days: 0 },
  { label: '最近3天', days: 3 },
  { label: '最近7天', days: 7 },
  { label: '最近30天', days: 30 },
];

export function AlarmFiltersPanel({ filters, onChange, onReset }) {
  const [startDateOpen, setStartDateOpen] = useState(false);
  const [endDateOpen, setEndDateOpen] = useState(false);

  const hasActiveFilters = 
    (filters.status && filters.status !== 'all') ||
    (filters.level && filters.level !== 'all') ||
    (filters.type && filters.type !== 'all') ||
    filters.startDate ||
    filters.endDate ||
    filters.searchQuery;

  const handleQuickDateSelect = (days) => {
    const end = new Date();
    const start = days === 0 
      ? new Date(end.getFullYear(), end.getMonth(), end.getDate())
      : subDays(end, days);
    onChange({ ...filters, startDate, endDate: end });
  };

  const isQuickRangeActive = (days) => {
    if (!filters.startDate || !filters.endDate) return false;
    const end = new Date();
    const expectedStart = days === 0
      ? new Date(end.getFullYear(), end.getMonth(), end.getDate())
      : subDays(end, days);
    return Math.abs(filters.startDate.getTime() - expectedStart.getTime()) < 60000;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Filter className="w-4 h-4" />
            筛选条件
          </CardTitle>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={onReset} className="h-8">
              <X className="w-4 h-4 mr-1" />
              重置
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 搜索框 */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="搜索设备、传感器、告警内容..."
            value={filters.searchQuery || ''}
            onChange={(e) => onChange({ ...filters, searchQuery: e.target.value })}
            className="pl-9"
          />
        </div>

        {/* 状态筛选 */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">告警状态</label>
          <div className="flex flex-wrap gap-2">
            {statusOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => onChange({ ...filters, status: option.value })}
                className={cn(
                  'px-3 py-1.5 rounded-full text-sm font-medium transition-colors border',
                  filters.status === option.value || (!filters.status && option.value === 'all')
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                )}
              >
                <span className={cn('inline-block w-2 h-2 rounded-full mr-2', option.color)} />
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* 级别筛选 */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">告警级别</label>
          <div className="flex flex-wrap gap-2">
            {levelOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => onChange({ ...filters, level: option.value })}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors border',
                  filters.level === option.value || (!filters.level && option.value === 'all')
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                )}
              >
                <span className={option.color}>{option.icon}</span>
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* 类型筛选 */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">告警类型</label>
          <div className="flex flex-wrap gap-2">
            {typeOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => onChange({ ...filters, type: option.value })}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors border',
                  filters.type === option.value || (!filters.type && option.value === 'all')
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                )}
              >
                {option.icon}
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* 时间范围 */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">时间范围</label>
          
          {/* 快速选择 */}
          <div className="flex flex-wrap gap-2">
            {quickDateRanges.map((range) => (
              <Button
                key={range.label}
                variant={isQuickRangeActive(range.days) ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleQuickDateSelect(range.days)}
              >
                {range.label}
              </Button>
            ))}
          </div>

          {/* 自定义日期 */}
          <div className="flex items-center gap-2">
            <Popover open={startDateOpen} onOpenChange={setStartDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-[160px] justify-start text-left font-normal',
                    !filters.startDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {filters.startDate ? (
                    format(filters.startDate, 'yyyy-MM-dd', { locale: zhCN })
                  ) : (
                    <span>开始日期</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={filters.startDate}
                  onSelect={(date) => {
                    onChange({ ...filters, startDate: date });
                    setStartDateOpen(false);
                  }}
                  locale={zhCN}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <span className="text-slate-500">至</span>

            <Popover open={endDateOpen} onOpenChange={setEndDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-[160px] justify-start text-left font-normal',
                    !filters.endDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {filters.endDate ? (
                    format(filters.endDate, 'yyyy-MM-dd', { locale: zhCN })
                  ) : (
                    <span>结束日期</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={filters.endDate}
                  onSelect={(date) => {
                    onChange({ ...filters, endDate: date });
                    setEndDateOpen(false);
                  }}
                  locale={zhCN}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* 已选筛选标签 */}
        {hasActiveFilters && (
          <div className="pt-2 border-t">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-slate-500">已选筛选:</span>
              {filters.status && filters.status !== 'all' && (
                <Badge variant="secondary" className="gap-1">
                  状态: {statusOptions.find(s => s.value === filters.status)?.label}
                  <X 
                    className="w-3 h-3 cursor-pointer" 
                    onClick={() => onChange({ ...filters, status: 'all' })}
                  />
                </Badge>
              )}
              {filters.level && filters.level !== 'all' && (
                <Badge variant="secondary" className="gap-1">
                  级别: {levelOptions.find(l => l.value === filters.level)?.label}
                  <X 
                    className="w-3 h-3 cursor-pointer" 
                    onClick={() => onChange({ ...filters, level: 'all' })}
                  />
                </Badge>
              )}
              {filters.type && filters.type !== 'all' && (
                <Badge variant="secondary" className="gap-1">
                  类型: {typeOptions.find(t => t.value === filters.type)?.label}
                  <X 
                    className="w-3 h-3 cursor-pointer" 
                    onClick={() => onChange({ ...filters, type: 'all' })}
                  />
                </Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
