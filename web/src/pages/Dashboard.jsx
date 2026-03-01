import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRealtimeData, formatDuration, getStatusColor } from '@/hooks/useRealtimeData';
import { SensorGroupCard } from '@/components/dashboard/SensorGroupCard';
import { ControlStatusPanel } from '@/components/dashboard/ControlStatusPanel';
import { TemperatureChart } from '@/components/dashboard/TemperatureChart';
import { Thermometer, Activity, Droplets, AlertCircle, RefreshCw, Wifi, Flame } from 'lucide-react';

export function Dashboard() {
  const { 
    groups, 
    controlStatus, 
    systemOverview, 
    historyData,
    loading, 
    lastUpdate, 
    refetch 
  } = useRealtimeData(5000); // 5秒刷新一次

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* 页面头部 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">监控仪表盘</h1>
            <p className="text-slate-500">
              实时监测 4 组 × 4 路温度传感器
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500">
              上次更新: {lastUpdate.toLocaleTimeString()}
            </span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={refetch}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              刷新
            </Button>
          </div>
        </div>

        {/* 状态概览卡片 */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {/* 平均温度 */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">平均温度</p>
                  <div className="mt-2 flex items-baseline">
                    <span className="text-3xl font-bold text-slate-800">
                      {loading ? '--' : `${systemOverview?.averageTemp}°C`}
                    </span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                  <Thermometer className="w-6 h-6 text-blue-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 水泵状态 */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">水泵状态</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`text-2xl font-bold ${
                      controlStatus?.ch4Pump ? 'text-blue-600' : 'text-slate-600'
                    }`}>
                      {loading ? '--' : controlStatus?.ch4Pump ? '运行中' : '停止'}
                    </span>
                    {controlStatus?.ch4Pump && (
                      <span className="text-xs text-slate-500">
                        {formatDuration(controlStatus.ch4RunningTime)}
                      </span>
                    )}
                  </div>
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  controlStatus?.ch4Pump ? 'bg-blue-50' : 'bg-slate-50'
                }`}>
                  <Droplets className={`w-6 h-6 ${
                    controlStatus?.ch4Pump ? 'text-blue-500' : 'text-slate-400'
                  }`} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 滑油泵状态 */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">滑油泵</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`text-2xl font-bold ${
                      controlStatus?.ch5Pump ? 'text-orange-600' : 'text-slate-600'
                    }`}>
                      {loading ? '--' : controlStatus?.ch5Pump ? '运行中' : '待机'}
                    </span>
                    {controlStatus?.ch5Pump && (
                      <span className="text-xs text-slate-500">
                        剩{formatDuration(controlStatus.ch5RemainingTime)}
                      </span>
                    )}
                  </div>
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  controlStatus?.ch5Pump ? 'bg-orange-50' : 'bg-slate-50'
                }`}>
                  <Activity className={`w-6 h-6 ${
                    controlStatus?.ch5Pump ? 'text-orange-500' : 'text-slate-400'
                  }`} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 加热器状态 */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">加热器状态</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`text-2xl font-bold ${
                      controlStatus?.heaterOn ? 'text-orange-600' : 'text-slate-600'
                    }`}>
                      {loading ? '--' : controlStatus?.heaterOn ? '加热中' : '待机'}
                    </span>
                    {controlStatus?.heaterOn && (
                      <span className="text-xs text-slate-500">
                        {controlStatus.heaterPower}%
                      </span>
                    )}
                  </div>
                  {controlStatus?.heaterOn && (
                    <div className="text-xs text-slate-400 mt-1">
                      已运行 {formatDuration(controlStatus.heaterRunningTime)}
                    </div>
                  )}
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  controlStatus?.heaterOn ? 'bg-orange-50' : 'bg-slate-50'
                }`}>
                  <Flame className={`w-6 h-6 ${
                    controlStatus?.heaterOn ? 'text-orange-500' : 'text-slate-400'
                  }`} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 控制状态面板 */}
        <ControlStatusPanel 
          status={controlStatus}
          onEmergencyStop={() => alert('紧急停止功能暂未实现')}
          onForceHeating={() => alert('强制加热功能暂未实现')}
        />

        {/* 温度趋势图表 */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-800">24小时温度趋势</h2>
                <p className="text-sm text-slate-500">最近 24 小时各传感器组温度变化</p>
              </div>
            </div>
            <TemperatureChart data={historyData} height={300} />
          </CardContent>
        </Card>

        {/* 传感器组卡片网格 */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-800">传感器组状态</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {loading ? (
              Array.from({ length: 4 }, (_, i) => (
                <Card key={i} className="h-80">
                  <CardContent className="h-full flex items-center justify-center">
                    <RefreshCw className="w-8 h-8 text-slate-300 animate-spin" />
                  </CardContent>
                </Card>
              ))
            ) : groups.length > 0 ? (
              groups.map((group) => (
                <SensorGroupCard key={group.id} group={group} />
              ))
            ) : (
              <div className="col-span-4 text-center py-12">
                <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">暂无传感器数据</p>
              </div>
            )}
          </div>
        </div>

        {/* 系统状态摘要 */}
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="py-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${getStatusColor('online')}`} />
                  <span className="text-sm text-slate-600">
                    在线: {systemOverview?.onlineDevices ?? 0}/4
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${getStatusColor('alarm')}`} />
                  <span className="text-sm text-slate-600">
                    告警: {systemOverview?.activeAlarms ?? 0}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Wifi className="w-4 h-4" />
                <span>数据每 5 秒自动刷新</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
