import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { AlertTriangle, CheckCircle2, Clock, TrendingUp, Activity, Bell } from 'lucide-react';

export function AlarmStats({ statistics }) {
  if (!statistics) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="h-32 animate-pulse bg-slate-100" />
        ))}
      </div>
    );
  }

  const total = statistics.total || 1; // 避免除以零

  return (
    <div className="space-y-4">
      {/* 主要统计卡片 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* 未确认告警 */}
        <Card className={statistics.unconfirmed > 0 ? 'border-red-200 bg-red-50/30' : ''}>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">未确认告警</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-bold text-slate-800">
                    {statistics.unconfirmed}
                  </span>
                  <span className="text-sm text-slate-500">
                    / {statistics.total}
                  </span>
                </div>
                <div className="mt-2">
                  <Progress 
                    value={(statistics.unconfirmed / total) * 100} 
                    className="h-1.5"
                  />
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                <Bell className="w-5 h-5 text-red-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 严重告警 */}
        <Card className={statistics.critical > 0 ? 'border-red-200 bg-red-50/30' : ''}>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">严重告警</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-bold text-slate-800">
                    {statistics.critical}
                  </span>
                  <span className="text-sm text-slate-500">
                    / {statistics.total}
                  </span>
                </div>
                <div className="mt-2">
                  <Progress 
                    value={(statistics.critical / total) * 100} 
                    className="h-1.5 bg-red-100"
                  />
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 今日告警 */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">今日告警</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-bold text-slate-800">
                    {statistics.today}
                  </span>
                  <span className="text-sm text-slate-500">
                    条
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-1 text-sm">
                  <TrendingUp className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-500">
                    本周: {statistics.thisWeek}
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Clock className="w-5 h-5 text-blue-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 已解决 */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">已解决</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-bold text-slate-800">
                    {statistics.resolved}
                  </span>
                  <span className="text-sm text-slate-500">
                    / {statistics.total}
                  </span>
                </div>
                <div className="mt-2">
                  <Progress 
                    value={(statistics.resolved / total) * 100} 
                    className="h-1.5 bg-green-100"
                  />
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 详细统计 */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* 按状态统计 */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Activity className="w-4 h-4" />
              按状态分布
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <StatBar 
              label="未确认" 
              value={statistics.unconfirmed} 
              total={total}
              color="bg-red-500"
            />
            <StatBar 
              label="已确认" 
              value={statistics.confirmed} 
              total={total}
              color="bg-orange-500"
            />
            <StatBar 
              label="已解决" 
              value={statistics.resolved} 
              total={total}
              color="bg-green-500"
            />
          </CardContent>
        </Card>

        {/* 按级别统计 */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              按级别分布
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <StatBar 
              label="严重" 
              value={statistics.critical} 
              total={total}
              color="bg-red-500"
            />
            <StatBar 
              label="警告" 
              value={statistics.warning} 
              total={total}
              color="bg-orange-500"
            />
            <StatBar 
              label="提示" 
              value={statistics.info} 
              total={total}
              color="bg-blue-500"
            />
          </CardContent>
        </Card>

        {/* 处理效率 */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              处理效率
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center py-2">
              <div className="text-4xl font-bold text-slate-800">
                {Math.round((statistics.resolved / total) * 100)}%
              </div>
              <div className="text-sm text-slate-500 mt-1">解决率</div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">待处理</span>
                <span className="font-medium text-slate-700">
                  {statistics.unconfirmed + statistics.confirmed}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">已处理</span>
                <span className="font-medium text-green-600">
                  {statistics.resolved}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatBar({ label, value, total, color }) {
  const percentage = total > 0 ? (value / total) * 100 : 0;
  
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-slate-600">{label}</span>
        <span className="font-medium text-slate-800">
          {value} ({percentage.toFixed(1)}%)
        </span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div 
          className={`h-full ${color} rounded-full transition-all duration-500`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
