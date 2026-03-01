import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Thermometer, Battery, Wifi, AlertCircle } from 'lucide-react';
import { getStatusColor, getStatusText } from '@/hooks/useRealtimeData';

export function SensorGroupCard({ group }) {
  const statusColor = getStatusColor(group.status);
  const statusText = getStatusText(group.status);
  
  // 获取主温度显示（平均温度或最低温度）
  const displayTemp = group.status === 'alarm' 
    ? group.minTemp  // 报警时显示最低温度
    : group.averageTemp;

  return (
    <Card className={`hover:shadow-lg transition-all duration-200 ${
      group.status === 'alarm' ? 'ring-2 ring-red-500 ring-offset-2' : ''
    }`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-800">{group.name}</h3>
            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium text-white ${statusColor}`}>
              {group.status === 'alarm' && <AlertCircle className="w-3 h-3" />}
              {statusText}
            </span>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* 主温度显示 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              group.status === 'alarm' ? 'bg-red-500' : 
              group.status === 'offline' ? 'bg-slate-400' : 'bg-blue-500'
            }`}>
              <Thermometer className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className={`text-3xl font-bold ${
                group.status === 'alarm' ? 'text-red-600' : 'text-slate-800'
              }`}>
                {group.status === 'offline' ? '--' : `${displayTemp}°C`}
              </div>
              <div className="text-xs text-slate-500">
                {group.status === 'alarm' ? '最低温度' : '平均温度'}
              </div>
            </div>
          </div>
        </div>

        {/* 4个通道详情 */}
        <div className="space-y-2">
          {group.sensors.map((sensor) => (
            <div 
              key={sensor.id}
              className={`flex items-center justify-between p-2 rounded-lg ${
                sensor.status === 'alarm' ? 'bg-red-50' : 
                sensor.status === 'offline' ? 'bg-slate-50' : 'bg-slate-50/50'
              }`}
            >
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${getStatusColor(sensor.status)}`} />
                <span className="text-sm text-slate-600">
                  通道{sensor.sensorId}
                </span>
              </div>
              <div className={`text-sm font-medium ${
                sensor.status === 'alarm' ? 'text-red-600' : 'text-slate-700'
              }`}>
                {sensor.status === 'offline' ? '--°C' : `${sensor.temperature}°C`}
              </div>
            </div>
          ))}
        </div>

        {/* 电池和信号状态 */}
        {group.status !== 'offline' && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Battery className="w-3.5 h-3.5" />
              <span>{group.sensors[0]?.battery ?? '--'}%</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Wifi className="w-3.5 h-3.5" />
              <span>{group.sensors[0]?.signal ?? '--'}dBm</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
