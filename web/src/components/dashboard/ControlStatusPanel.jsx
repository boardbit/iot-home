import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Power, AlertTriangle, Droplets, Activity, Flame } from 'lucide-react';
import { formatDuration } from '@/hooks/useRealtimeData';

export function ControlStatusPanel({ 
  status, 
  onEmergencyStop,
  onForceHeating 
}) {
  if (!status) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-slate-800">加热控制状态</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-24 flex items-center justify-center text-slate-400">
            加载中...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-slate-800">加热控制状态</CardTitle>
          {status.ch3Alarm && (
            <div className="flex items-center gap-2 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
              <AlertTriangle className="w-4 h-4" />
              低温告警
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 控制通道状态 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* CH3 警示灯 */}
          <div className={`p-4 rounded-xl ${
            status.ch3Alarm ? 'bg-red-50 border border-red-200' : 'bg-slate-50'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className={`w-5 h-5 ${
                status.ch3Alarm ? 'text-red-500' : 'text-slate-400'
              }`} />
              <span className="text-sm font-medium text-slate-700">CH3 警示灯</span>
            </div>
            <div className={`text-lg font-bold ${
              status.ch3Alarm ? 'text-red-600' : 'text-slate-600'
            }`}>
              {status.ch3Alarm ? '🔴 报警中' : '⚪ 正常'}
            </div>
          </div>

          {/* CH4 水泵 */}
          <div className={`p-4 rounded-xl ${
            status.ch4Pump ? 'bg-blue-50 border border-blue-200' : 'bg-slate-50'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              <Droplets className={`w-5 h-5 ${
                status.ch4Pump ? 'text-blue-500' : 'text-slate-400'
              }`} />
              <span className="text-sm font-medium text-slate-700">CH4 水泵</span>
            </div>
            <div className={`text-lg font-bold ${
              status.ch4Pump ? 'text-blue-600' : 'text-slate-600'
            }`}>
              {status.ch4Pump ? '🔵 运行中' : '⚪ 停止'}
            </div>
            {status.ch4Pump && (
              <div className="text-xs text-slate-500 mt-1">
                已运行 {formatDuration(status.ch4RunningTime)}
              </div>
            )}
          </div>

          {/* CH5 滑油泵 */}
          <div className={`p-4 rounded-xl ${
            status.ch5Pump ? 'bg-orange-50 border border-orange-200' : 'bg-slate-50'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              <Activity className={`w-5 h-5 ${
                status.ch5Pump ? 'text-orange-500' : 'text-slate-400'
              }`} />
              <span className="text-sm font-medium text-slate-700">CH5 滑油泵</span>
            </div>
            <div className={`text-lg font-bold ${
              status.ch5Pump ? 'text-orange-600' : 'text-slate-600'
            }`}>
              {status.ch5Pump ? '🟠 运行中' : '⚪ 待机'}
            </div>
            {status.ch5Pump && (
              <div className="text-xs text-slate-500 mt-1">
                剩余 {formatDuration(status.ch5RemainingTime)}
              </div>
            )}
          </div>

          {/* 加热器 */}
          <div className={`p-4 rounded-xl ${
            status.heaterOn ? 'bg-orange-50 border border-orange-200' : 'bg-slate-50'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              <Flame className={`w-5 h-5 ${
                status.heaterOn ? 'text-orange-500' : 'text-slate-400'
              }`} />
              <span className="text-sm font-medium text-slate-700">加热器</span>
            </div>
            <div className={`text-lg font-bold ${
              status.heaterOn ? 'text-orange-600' : 'text-slate-600'
            }`}>
              {status.heaterOn ? `🔥 加热中 ${status.heaterPower}%` : '⚪ 待机'}
            </div>
            {status.heaterOn && (
              <div className="text-xs text-slate-500 mt-1">
                已运行 {formatDuration(status.heaterRunningTime)}
              </div>
            )}
          </div>
        </div>

        {/* 控制按钮 */}
        <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
          <Button 
            variant="destructive"
            onClick={onEmergencyStop}
            className="bg-red-600 hover:bg-red-700"
          >
            <Power className="w-4 h-4 mr-2" />
            紧急停止
          </Button>
          
          <Button 
            variant="outline"
            onClick={onForceHeating}
            className="border-orange-300 text-orange-700 hover:bg-orange-50"
          >
            <Flame className="w-4 h-4 mr-2" />
            强制加热
          </Button>
          
          <Button variant="outline">
            切换自动模式
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
