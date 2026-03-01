import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Calendar as CalendarIcon, Clock } from 'lucide-react';

const quickRanges = [
  { label: '最近1小时', hours: 1 },
  { label: '最近24小时', hours: 24 },
  { label: '最近7天', days: 7 },
  { label: '最近30天', days: 30 },
];

export function DateRangePicker({ value, onChange }) {
  const [startTimeOpen, setStartTimeOpen] = useState(false);
  const [endTimeOpen, setEndTimeOpen] = useState(false);

  const handleQuickSelect = (range) => {
    const end = new Date();
    const start = new Date();
    if (range.hours) {
      start.setHours(start.getHours() - range.hours);
    } else if (range.days) {
      start.setDate(start.getDate() - range.days);
    }
    onChange({ start, end });
  };

  // 检查是否是当前选中的快速选项
  const isQuickRangeActive = (range) => {
    const now = new Date();
    const expectedStart = new Date();
    if (range.hours) {
      expectedStart.setHours(expectedStart.getHours() - range.hours);
    } else if (range.days) {
      expectedStart.setDate(expectedStart.getDate() - range.days);
    }
    const diffStart = Math.abs(value.start.getTime() - expectedStart.getTime());
    const diffEnd = Math.abs(value.end.getTime() - now.getTime());
    return diffStart < 60000 && diffEnd < 60000; // 1分钟内误差
  };

  return (
    <div className="space-y-4">
      {/* 快速选择按钮 */}
      <div className="flex flex-wrap gap-2">
        {quickRanges.map((range) => (
          <Button
            key={range.label}
            variant={isQuickRangeActive(range) ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleQuickSelect(range)}
          >
            {range.label}
          </Button>
        ))}
      </div>

      {/* 自定义时间范围 */}
      <div className="flex flex-wrap items-center gap-2">
        {/* 开始日期 */}
        <Popover open={startTimeOpen} onOpenChange={setStartTimeOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'w-[200px] justify-start text-left font-normal',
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
          <PopoverContent className="w-auto p-0" align="start">
            <div className="p-3 border-b">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-slate-500" />
                <span className="text-sm font-medium">时间选择</span>
              </div>
              <TimeInput
                value={value.start}
                onChange={(time) => {
                  onChange({ ...value, start: time });
                }}
              />
            </div>
            <Calendar
              mode="single"
              selected={value.start}
              onSelect={(date) => {
                if (date) {
                  const newDate = new Date(date);
                  newDate.setHours(value.start.getHours(), value.start.getMinutes());
                  onChange({ ...value, start: newDate });
                }
              }}
              locale={zhCN}
              initialFocus
            />
          </PopoverContent>
        </Popover>

        <span className="text-slate-500">至</span>

        {/* 结束日期 */}
        <Popover open={endTimeOpen} onOpenChange={setEndTimeOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'w-[200px] justify-start text-left font-normal',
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
          <PopoverContent className="w-auto p-0" align="start">
            <div className="p-3 border-b">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-slate-500" />
                <span className="text-sm font-medium">时间选择</span>
              </div>
              <TimeInput
                value={value.end}
                onChange={(time) => {
                  onChange({ ...value, end: time });
                }}
              />
            </div>
            <Calendar
              mode="single"
              selected={value.end}
              onSelect={(date) => {
                if (date) {
                  const newDate = new Date(date);
                  newDate.setHours(value.end.getHours(), value.end.getMinutes());
                  onChange({ ...value, end: newDate });
                }
              }}
              locale={zhCN}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}

// 时间输入组件
function TimeInput({ value, onChange }) {
  const hours = value.getHours().toString().padStart(2, '0');
  const minutes = value.getMinutes().toString().padStart(2, '0');

  const handleHourChange = (e) => {
    const newHours = Math.max(0, Math.min(23, parseInt(e.target.value) || 0));
    const newDate = new Date(value);
    newDate.setHours(newHours);
    onChange(newDate);
  };

  const handleMinuteChange = (e) => {
    const newMinutes = Math.max(0, Math.min(59, parseInt(e.target.value) || 0));
    const newDate = new Date(value);
    newDate.setMinutes(newMinutes);
    onChange(newDate);
  };

  return (
    <div className="flex items-center gap-2">
      <input
        type="number"
        min={0}
        max={23}
        value={hours}
        onChange={handleHourChange}
        className="w-16 px-2 py-1 border rounded text-center text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <span className="text-slate-500">:</span>
      <input
        type="number"
        min={0}
        max={59}
        value={minutes}
        onChange={handleMinuteChange}
        className="w-16 px-2 py-1 border rounded text-center text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );
}
