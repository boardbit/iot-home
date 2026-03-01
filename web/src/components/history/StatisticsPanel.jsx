import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Activity, Thermometer, AlertTriangle, Clock } from 'lucide-react';

export function StatisticsPanel({ data }) {
  // 计算整体统计
  const overallStats = (() => {
    if (data.length === 0) return null;

    const temps = data.map((d) => d.temperature);
    const max = Math.max(...temps);
    const min = Math.min(...temps);
    const avg = temps.reduce((a, b) => a + b, 0) / temps.length;
    const variance = temps.reduce((sum, t) => sum + Math.pow(t - avg, 2), 0) / temps.length;
    const stdDev = Math.sqrt(variance);

    // 告警次数（温度低于18度或高于30度）
    const alarmCount = data.filter(
      (d) => d.temperature < 18 || d.temperature > 30
    ).length;

    // 数据点数量
    const dataPointCount = data.length;

    // 传感器数量
    const sensorCount = new Set(data.map((d) => d.sensorId)).size;

    return {
      max,
      min,
      avg,
      stdDev,
      alarmCount,
      dataPointCount,
      sensorCount,
    };
  })();

  // 计算每个传感器的统计
  const sensorStats = (() => {
    const groups = {};
    data.forEach((item) => {
      if (!groups[item.sensorId]) {
        groups[item.sensorId] = [];
      }
      groups[item.sensorId].push(item);
    });

    return Object.entries(groups).map(([sensorId, items]) => {
      const temps = items.map((d) => d.temperature);
      const max = Math.max(...temps);
      const min = Math.min(...temps);
      const avg = temps.reduce((a, b) => a + b, 0) / temps.length;
      const alarmCount = items.filter(
        (d) => d.temperature < 18 || d.temperature > 30
      ).length;

      return {
        sensorId,
        sensorName: items[0]?.sensorName || sensorId,
        max,
        min,
        avg,
        count: items.length,
        alarmCount,
      };
    });
  })();

  if (!overallStats) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-slate-400">
            <Activity className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>暂无数据，请选择时间范围和传感器后查询</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* 整体统计卡片 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="最高温度"
          value={`${overallStats.max.toFixed(1)}°C`}
          icon={<TrendingUp className="w-5 h-5" />}
          iconClass="bg-red-50 text-red-500"
          trend={overallStats.max > 28 ? '偏高' : '正常'}
          trendClass={overallStats.max > 28 ? 'text-red-500' : 'text-green-500'}
        />
        <StatCard
          title="最低温度"
          value={`${overallStats.min.toFixed(1)}°C`}
          icon={<TrendingDown className="w-5 h-5" />}
          iconClass="bg-blue-50 text-blue-500"
          trend={overallStats.min < 20 ? '偏低' : '正常'}
          trendClass={overallStats.min < 20 ? 'text-orange-500' : 'text-green-500'}
        />
        <StatCard
          title="平均温度"
          value={`${overallStats.avg.toFixed(1)}°C`}
          icon={<Thermometer className="w-5 h-5" />}
          iconClass="bg-amber-50 text-amber-500"
          trend={`标准差 ${overallStats.stdDev.toFixed(2)}`}
          trendClass="text-slate-500"
        />
        <StatCard
          title="告警次数"
          value={overallStats.alarmCount.toString()}
          icon={<AlertTriangle className="w-5 h-5" />}
          iconClass={overallStats.alarmCount > 0 ? 'bg-red-50 text-red-500' : 'bg-green-50 text-green-500'}
          trend={overallStats.alarmCount > 0 ? '需关注' : '正常'}
          trendClass={overallStats.alarmCount > 0 ? 'text-orange-500' : 'text-green-500'}
        />
      </div>

      {/* 传感器详细统计 */}
      {sensorStats.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="w-4 h-4" />
              传感器详细统计
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="text-left py-2 px-2 font-medium text-slate-600">传感器</th>
                    <th className="text-center py-2 px-2 font-medium text-slate-600">数据点</th>
                    <th className="text-center py-2 px-2 font-medium text-slate-600">最高</th>
                    <th className="text-center py-2 px-2 font-medium text-slate-600">最低</th>
                    <th className="text-center py-2 px-2 font-medium text-slate-600">平均</th>
                    <th className="text-center py-2 px-2 font-medium text-slate-600">告警</th>
                  </tr>
                </thead>
                <tbody>
                  {sensorStats.map((stat) => (
                    <tr 
                      key={stat.sensorId} 
                      className="border-b border-slate-50 last:border-0 hover:bg-slate-50"
                    >
                      <td className="py-2 px-2">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-blue-500" />
                          <span className="font-medium text-slate-700">{stat.sensorName}</span>
                        </div>
                      </td>
                      <td className="text-center py-2 px-2 text-slate-600">{stat.count}</td>
                      <td className="text-center py-2 px-2 text-red-600 font-medium">
                        {stat.max.toFixed(1)}°C
                      </td>
                      <td className="text-center py-2 px-2 text-blue-600 font-medium">
                        {stat.min.toFixed(1)}°C
                      </td>
                      <td className="text-center py-2 px-2 text-slate-700">
                        {stat.avg.toFixed(1)}°C
                      </td>
                      <td className="text-center py-2 px-2">
                        {stat.alarmCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                            <AlertTriangle className="w-3 h-3" />
                            {stat.alarmCount}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 数据概览 */}
      <div className="flex items-center gap-4 text-sm text-slate-500 bg-slate-50 rounded-lg px-4 py-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4" />
          <span>共 {overallStats.dataPointCount} 条数据</span>
        </div>
        <div className="w-px h-4 bg-slate-300" />
        <div>
          <span>涉及 {overallStats.sensorCount} 个传感器</span>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, iconClass, trend, trendClass }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
            {trend && (
              <p className={`text-xs mt-1 ${trendClass}`}>{trend}</p>
            )}
          </div>
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconClass}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
