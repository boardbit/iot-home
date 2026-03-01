import { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import { AlarmStats } from '@/components/alarms/AlarmStats';
import { AlarmFiltersPanel } from '@/components/alarms/AlarmFilters';
import { AlarmList } from '@/components/alarms/AlarmList';
import { useAlarms } from '@/hooks/useAlarms';
import { Bell, CheckCircle2, AlertTriangle, RefreshCw, Settings } from 'lucide-react';

export function Alarms() {
  const [filters, setFilters] = useState({
    status: 'all',
    level: 'all',
    type: 'all',
  });
  
  const { 
    alarms, 
    statistics, 
    loading,
    confirmAlarm, 
    confirmMultiple,
    resolveAlarm,
    updateFilters,
    resetFilters 
  } = useAlarms(filters);

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    updateFilters(newFilters);
  };

  const handleReset = () => {
    const defaultFilters = { status: 'all', level: 'all', type: 'all' };
    setFilters(defaultFilters);
    resetFilters();
  };

  // 确认所有未确认告警
  const handleConfirmAll = () => {
    const unconfirmedIds = alarms
      .filter(a => a.status === 'unconfirmed')
      .map(a => a.id);
    if (unconfirmedIds.length > 0) {
      confirmMultiple(unconfirmedIds);
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* 页面头部 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">告警管理</h1>
            <p className="text-slate-500">
              查看和处理系统告警事件，共 {statistics?.total || 0} 条记录
            </p>
          </div>
          <div className="flex items-center gap-2">
            {statistics && statistics.unconfirmed > 0 && (
              <Button 
                variant="outline" 
                onClick={handleConfirmAll}
                className="text-orange-600 border-orange-200 hover:bg-orange-50"
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                确认全部未确认 ({statistics.unconfirmed})
              </Button>
            )}
            <Button variant="outline" onClick={() => window.location.reload()}>
              <RefreshCw className="mr-2 h-4 w-4" />
              刷新
            </Button>
            <Button variant="outline">
              <Settings className="mr-2 h-4 w-4" />
              通知设置
            </Button>
          </div>
        </div>

        {/* 告警统计 */}
        <AlarmStats statistics={statistics} />

        {/* 未确认告警提醒 */}
        {statistics && statistics.unconfirmed > 0 && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="py-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-red-800">
                    有 {statistics.unconfirmed} 条未确认告警
                  </h3>
                  <p className="text-sm text-red-600 mt-0.5">
                    请及时查看并确认告警信息，以便及时响应异常情况
                  </p>
                </div>
                <Button 
                  variant="destructive"
                  onClick={() => handleFilterChange({ ...filters, status: 'unconfirmed' })}
                >
                  查看未确认
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 主要内容区 */}
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          {/* 筛选面板 */}
          <div className="space-y-4">
            <AlarmFiltersPanel 
              filters={filters}
              onChange={handleFilterChange}
              onReset={handleReset}
            />
            
            {/* 快捷筛选 */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">快捷筛选</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <QuickFilterButton 
                  label="全部告警"
                  count={statistics?.total || 0}
                  active={filters.status === 'all' || !filters.status}
                  onClick={() => handleFilterChange({ ...filters, status: 'all' })}
                  icon={<Bell className="w-4 h-4" />}
                />
                <QuickFilterButton 
                  label="未确认"
                  count={statistics?.unconfirmed || 0}
                  active={filters.status === 'unconfirmed'}
                  onClick={() => handleFilterChange({ ...filters, status: 'unconfirmed' })}
                  icon={<AlertTriangle className="w-4 h-4" />}
                  color="red"
                />
                <QuickFilterButton 
                  label="已确认"
                  count={statistics?.confirmed || 0}
                  active={filters.status === 'confirmed'}
                  onClick={() => handleFilterChange({ ...filters, status: 'confirmed' })}
                  icon={<CheckCircle2 className="w-4 h-4" />}
                  color="orange"
                />
                <QuickFilterButton 
                  label="已解决"
                  count={statistics?.resolved || 0}
                  active={filters.status === 'resolved'}
                  onClick={() => handleFilterChange({ ...filters, status: 'resolved' })}
                  icon={<CheckCircle2 className="w-4 h-4" />}
                  color="green"
                />
              </CardContent>
            </Card>

            {/* 告警趋势提示 */}
            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="py-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Bell className="w-4 h-4 text-blue-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-slate-700">告警趋势</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      今日告警 {statistics?.today || 0} 条，本周 {statistics?.thisWeek || 0} 条
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 告警列表 */}
          <div className="space-y-4">
            <AlarmList 
              alarms={alarms}
              onConfirm={confirmAlarm}
              onConfirmMultiple={confirmMultiple}
              onResolve={resolveAlarm}
              loading={loading}
            />
          </div>
        </div>

        {/* 底部说明 */}
        <div className="grid gap-4 md:grid-cols-3">
          <InfoCard
            title="告警级别说明"
            description="严重：温度超限/设备离线；警告：接近阈值；提示：一般信息。"
          />
          <InfoCard
            title="处理流程"
            description="收到告警 → 查看详情 → 确认告警 → 处理问题 → 标记已解决。"
          />
          <InfoCard
            title="通知设置"
            description="可配置邮件、短信、Webhook 等多种通知方式，确保及时收到告警。"
          />
        </div>
      </div>
    </MainLayout>
  );
}

function QuickFilterButton({ 
  label, 
  count, 
  active, 
  onClick, 
  icon,
  color = 'default' 
}) {
  const colorClasses = {
    default: active ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300',
    red: active ? 'bg-red-600 text-white border-red-600' : 'bg-white text-slate-600 border-slate-200 hover:border-red-200 hover:text-red-600',
    orange: active ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-slate-600 border-slate-200 hover:border-orange-200 hover:text-orange-500',
    green: active ? 'bg-green-500 text-white border-green-500' : 'bg-white text-slate-600 border-slate-200 hover:border-green-200 hover:text-green-500',
  };

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${colorClasses[color]}`}
    >
      <div className="flex items-center gap-2">
        {icon}
        {label}
      </div>
      <span className={`text-xs px-2 py-0.5 rounded-full ${active ? 'bg-white/20' : 'bg-slate-100'}`}>
        {count}
      </span>
    </button>
  );
}

function InfoCard({ title, description }) {
  return (
    <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
      <h4 className="font-medium text-slate-800 mb-1">{title}</h4>
      <p className="text-sm text-slate-500">{description}</p>
    </div>
  );
}
