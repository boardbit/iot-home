import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,  } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,  } from '@/components/ui/dropdown-menu';
import { AlertTriangle, AlertCircle, Info, CheckCircle2, Clock, MoreHorizontal, Check, X, Thermometer, Wifi, Battery, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { getAlarmTypeText, getAlarmLevelText, getAlarmStatusText, getAlarmLevelColor, getAlarmStatusColor } from '@/hooks/useAlarms';

const ITEMS_PER_PAGE = 10;

export function AlarmList({ 
  alarms, 
  onConfirm, 
  onConfirmMultiple,
  onResolve,
  loading 
}) {
  const [selectedAlarms, setSelectedAlarms] = useState(new Set());
  const [detailAlarm, setDetailAlarm] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  // 分页
  const totalPages = Math.ceil(alarms.length / ITEMS_PER_PAGE);
  const paginatedAlarms = alarms.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // 全选当前页
  const selectAllOnPage = (checked) => {
    if (checked) {
      const newSelected = new Set(selectedAlarms);
      paginatedAlarms.forEach(alarm => newSelected.add(alarm.id));
      setSelectedAlarms(newSelected);
    } else {
      const newSelected = new Set(selectedAlarms);
      paginatedAlarms.forEach(alarm => newSelected.delete(alarm.id));
      setSelectedAlarms(newSelected);
    }
  };

  // 选择单个
  const toggleSelect = (alarmId) => {
    const newSelected = new Set(selectedAlarms);
    if (newSelected.has(alarmId)) {
      newSelected.delete(alarmId);
    } else {
      newSelected.add(alarmId);
    }
    setSelectedAlarms(newSelected);
  };

  // 批量确认
  const handleBatchConfirm = () => {
    const ids = Array.from(selectedAlarms);
    onConfirmMultiple(ids);
    setSelectedAlarms(new Set());
  };

  // 获取类型图标
  const getTypeIcon = (type) => {
    switch (type) {
      case 'temperature_high':
      case 'temperature_low':
        return <Thermometer className="w-4 h-4" />;
      case 'device_offline':
        return <Wifi className="w-4 h-4" />;
      case 'battery_low':
        return <Battery className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  // 获取级别图标
  const getLevelIcon = (level) => {
    switch (level) {
      case 'critical':
        return <AlertTriangle className="w-4 h-4" />;
      case 'warning':
        return <AlertCircle className="w-4 h-4" />;
      case 'info':
        return <Info className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-800" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (alarms.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center">
            <Filter className="w-12 h-12 mx-auto text-slate-300 mb-4" />
            <h3 className="text-lg font-medium text-slate-700">暂无告警数据</h3>
            <p className="text-slate-500 mt-1">调整筛选条件后重试</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CardTitle className="text-base">告警列表</CardTitle>
            {selectedAlarms.size > 0 && (
              <Badge variant="secondary">
                已选 {selectedAlarms.size} 项
              </Badge>
            )}
          </div>
          
          {selectedAlarms.size > 0 && (
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleBatchConfirm}
              >
                <Check className="w-4 h-4 mr-1" />
                批量确认
              </Button>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setSelectedAlarms(new Set())}
              >
                <X className="w-4 h-4 mr-1" />
                取消选择
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        {/* 表头 */}
        <div className="grid grid-cols-[auto_1fr_1fr_1fr_auto] gap-4 px-4 py-3 bg-slate-50 border-b text-sm font-medium text-slate-600">
          <div className="flex items-center">
            <Checkbox 
              checked={paginatedAlarms.every(a => selectedAlarms.has(a.id))}
              onCheckedChange={selectAllOnPage}
            />
          </div>
          <div>告警信息</div>
          <div>设备/传感器</div>
          <div>时间</div>
          <div className="text-right">操作</div>
        </div>

        {/* 告警列表 */}
        <div className="divide-y">
          {paginatedAlarms.map((alarm) => (
            <div 
              key={alarm.id}
              className={cn(
                "grid grid-cols-[auto_1fr_1fr_1fr_auto] gap-4 px-4 py-4 items-center hover:bg-slate-50 transition-colors",
                alarm.status === 'unconfirmed' && 'bg-red-50/30',
                selectedAlarms.has(alarm.id) && 'bg-blue-50'
              )}
            >
              {/* 选择框 */}
              <div>
                <Checkbox 
                  checked={selectedAlarms.has(alarm.id)}
                  onCheckedChange={() => toggleSelect(alarm.id)}
                />
              </div>

              {/* 告警信息 */}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium',
                    getAlarmLevelColor(alarm.level)
                  )}>
                    {getLevelIcon(alarm.level)}
                    {getAlarmLevelText(alarm.level)}
                  </span>
                  <span className={cn(
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs border',
                    getAlarmStatusColor(alarm.status)
                  )}>
                    {alarm.status === 'resolved' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                    {getAlarmStatusText(alarm.status)}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  {getTypeIcon(alarm.type)}
                  <span className="text-sm font-medium text-slate-700 truncate">
                    {getAlarmTypeText(alarm.type)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 truncate">
                  {alarm.message}
                </p>
              </div>

              {/* 设备信息 */}
              <div className="text-sm">
                <div className="font-medium text-slate-700">{alarm.deviceName}</div>
                <div className="text-slate-500">{alarm.sensorName}</div>
              </div>

              {/* 时间 */}
              <div className="text-sm">
                <div className="text-slate-700">
                  {format(alarm.createdAt, 'MM-dd HH:mm', { locale: zhCN })}
                </div>
                <div className="text-xs text-slate-400">
                  {alarm.confirmedAt && `确认: ${format(alarm.confirmedAt, 'MM-dd HH:mm', { locale: zhCN })}`}
                </div>
              </div>

              {/* 操作 */}
              <div className="flex items-center justify-end gap-1">
                {alarm.status === 'unconfirmed' && (
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => onConfirm(alarm.id)}
                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                  >
                    <Check className="w-4 h-4 mr-1" />
                    确认
                  </Button>
                )}
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setDetailAlarm(alarm)}>
                      查看详情
                    </DropdownMenuItem>
                    {alarm.status === 'unconfirmed' && (
                      <DropdownMenuItem onClick={() => onConfirm(alarm.id)}>
                        确认告警
                      </DropdownMenuItem>
                    )}
                    {alarm.status !== 'resolved' && (
                      <DropdownMenuItem onClick={() => onResolve(alarm.id)}>
                        标记已解决
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ))}
        </div>

        {/* 分页 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t">
            <div className="text-sm text-slate-500">
              共 {alarms.length} 条，第 {currentPage}/{totalPages} 页
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      {/* 详情对话框 */}
      <Dialog open={!!detailAlarm} onOpenChange={() => setDetailAlarm(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {detailAlarm && getLevelIcon(detailAlarm.level)}
              告警详情
            </DialogTitle>
            <DialogDescription>
              告警 ID: {detailAlarm?.id}
            </DialogDescription>
          </DialogHeader>
          
          {detailAlarm && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-slate-500">告警级别</label>
                  <div className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded text-sm font-medium',
                    getAlarmLevelColor(detailAlarm.level)
                  )}>
                    {getAlarmLevelText(detailAlarm.level)}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-500">告警状态</label>
                  <div className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded text-sm border',
                    getAlarmStatusColor(detailAlarm.status)
                  )}>
                    {getAlarmStatusText(detailAlarm.status)}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-500">告警内容</label>
                <p className="text-sm text-slate-700">{detailAlarm.message}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-slate-500">设备</label>
                  <p className="text-sm font-medium text-slate-700">{detailAlarm.deviceName}</p>
                  <p className="text-xs text-slate-500">ID: {detailAlarm.deviceId}</p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-500">传感器</label>
                  <p className="text-sm font-medium text-slate-700">{detailAlarm.sensorName}</p>
                  <p className="text-xs text-slate-500">组{detailAlarm.groupId} / 通道{detailAlarm.sensorId}</p>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-500">发生时间</label>
                <p className="text-sm text-slate-700">
                  {format(detailAlarm.createdAt, 'yyyy-MM-dd HH:mm:ss', { locale: zhCN })}
                </p>
              </div>

              {detailAlarm.confirmedAt && (
                <div className="space-y-1">
                  <label className="text-xs text-slate-500">确认信息</label>
                  <p className="text-sm text-slate-700">
                    {format(detailAlarm.confirmedAt, 'yyyy-MM-dd HH:mm:ss', { locale: zhCN })}
                    {detailAlarm.confirmedBy && ` · ${detailAlarm.confirmedBy}`}
                  </p>
                </div>
              )}

              {detailAlarm.resolvedAt && (
                <div className="space-y-1">
                  <label className="text-xs text-slate-500">解决时间</label>
                  <p className="text-sm text-slate-700">
                    {format(detailAlarm.resolvedAt, 'yyyy-MM-dd HH:mm:ss', { locale: zhCN })}
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2">
            {detailAlarm?.status === 'unconfirmed' && (
              <Button onClick={() => { onConfirm(detailAlarm.id); setDetailAlarm(null); }}>
                <Check className="w-4 h-4 mr-1" />
                确认告警
              </Button>
            )}
            {detailAlarm?.status !== 'resolved' && (
              <Button 
                variant="outline" 
                onClick={() => { onResolve(detailAlarm?.id); setDetailAlarm(null); }}
              >
                标记已解决
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
