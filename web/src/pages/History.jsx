import { useState, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MainLayout } from '@/components/layout/MainLayout';
import { DateRangePicker } from '@/components/history/DateRangePicker';
import { SensorSelector } from '@/components/history/SensorSelector';
import { HistoryChart } from '@/components/history/HistoryChart';
import { StatisticsPanel } from '@/components/history/StatisticsPanel';
import { DataExport } from '@/components/history/DataExport';
import { Search, Loader2, AlertCircle, Clock } from 'lucide-react';
import { format, subHours } from 'date-fns';
import { zhCN } from 'date-fns/locale';

// 模拟历史数据生成器
function generateMockHistoryData(
  start,
  end,
  sensorIds
) {
  const data = [];
  const interval = 5 * 60 * 1000; // 5分钟一个数据点
  
  // 解析传感器ID格式: TH{deviceId}-{groupId}-{sensorId}
  const parseSensorId = (id) => {
    const parts = id.split('-');
    return {
      deviceId: parts[0],
      groupId: parseInt(parts[1]),
      sensorId: parseInt(parts[2]),
    };
  };

  for (const sensorId of sensorIds) {
    const { deviceId, groupId, sensorId: sId } = parseSensorId(sensorId);
    const sensorName = `传感器组 ${String.fromCharCode(64 + groupId)}-通道${sId}`;
    
    // 基础温度 (20-25度之间)
    const baseTemp = 20 + Math.random() * 5 + groupId * 0.5;
    
    for (let t = start.getTime(); t <= end.getTime(); t += interval) {
      const timestamp = new Date(t);
      // 模拟温度波动 (正弦波 + 随机噪声)
      const hourOfDay = timestamp.getHours();
      const dailyVariation = Math.sin((hourOfDay - 6) * Math.PI / 12) * 3;
      const noise = (Math.random() - 0.5) * 2;
      const temperature = baseTemp + dailyVariation + noise;
      
      // 偶尔产生告警数据
      const isAlarm = Math.random() < 0.02;
      const finalTemp = isAlarm ? 16 + Math.random() * 2 : temperature;

      data.push({
        timestamp,
        sensorId,
        sensorName,
        deviceId,
        groupId,
        temperature: parseFloat(finalTemp.toFixed(2)),
        battery: Math.floor(70 + Math.random() * 25),
      });
    }
  }

  return data.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

export function History() {
  // 默认最近24小时
  const [dateRange, setDateRange] = useState({
    start: subHours(new Date(), 24),
    end: new Date(),
  });
  
  // 默认全选所有传感器
  const [selectedSensors, setSelectedSensors] = useState([
    'TH001-1-1', 'TH001-1-2', 'TH001-1-3', 'TH001-1-4',
    'TH002-2-1', 'TH002-2-2', 'TH002-2-3', 'TH002-2-4',
    'TH003-3-1', 'TH003-3-2', 'TH003-3-3', 'TH003-3-4',
    'TH004-4-1', 'TH004-4-2', 'TH004-4-3', 'TH004-4-4',
  ]);
  
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastQuery, setLastQuery] = useState(null);

  // 查询数据
  const handleQuery = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // 模拟 API 调用延迟
      await new Promise((resolve) => setTimeout(resolve, 800));

      // 验证时间范围
      const maxRange = 90 * 24 * 60 * 60 * 1000; // 90天
      if (dateRange.end.getTime() - dateRange.start.getTime() > maxRange) {
        throw new Error('查询时间范围不能超过90天');
      }

      // 验证传感器选择
      if (selectedSensors.length === 0) {
        throw new Error('请至少选择一个传感器');
      }

      // 生成模拟数据
      const mockData = generateMockHistoryData(
        dateRange.start,
        dateRange.end,
        selectedSensors
      );

      setData(mockData);
      setLastQuery(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : '查询失败');
    } finally {
      setLoading(false);
    }
  }, [dateRange, selectedSensors]);

  // 初始加载
  useEffect(() => {
    handleQuery();
  }, []);

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* 页面头部 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">历史数据查询</h1>
            <p className="text-slate-500">
              查询和分析历史温度数据趋势
            </p>
          </div>
          {lastQuery && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Clock className="w-4 h-4" />
              <span>上次查询: {format(lastQuery, 'HH:mm:ss', { locale: zhCN })}</span>
            </div>
          )}
        </div>

        {/* 查询条件面板 */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Search className="w-5 h-5" />
              查询条件
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 时间范围选择 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">时间范围</label>
              <DateRangePicker value={dateRange} onChange={setDateRange} />
              <p className="text-xs text-slate-500">
                最大查询范围 90 天，数据点间隔 5 分钟
              </p>
            </div>

            {/* 传感器选择 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">传感器选择</label>
              <SensorSelector value={selectedSensors} onChange={setSelectedSensors} />
            </div>

            {/* 操作按钮 */}
            <div className="flex items-center gap-3 pt-2">
              <Button 
                onClick={handleQuery} 
                disabled={loading}
                className="min-w-[100px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    查询中...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    查询数据
                  </>
                )}
              </Button>
              
              <DataExport data={data} dateRange={dateRange} />
              
              {data.length > 0 && (
                <Badge variant="secondary" className="ml-auto">
                  共 {data.length} 条数据
                </Badge>
              )}
            </div>

            {/* 错误提示 */}
            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm">{error}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 统计信息面板 */}
        <StatisticsPanel data={data} />

        {/* 温度趋势图表 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">温度趋势分析</CardTitle>
          </CardHeader>
          <CardContent>
            {data.length > 0 ? (
              <HistoryChart data={data} height={450} />
            ) : (
              <div className="h-[400px] flex items-center justify-center text-slate-400">
                <div className="text-center">
                  <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>选择查询条件后点击"查询数据"查看趋势图</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 数据说明 */}
        <div className="grid gap-4 md:grid-cols-3">
          <InfoCard
            title="数据采样"
            description="系统每 5 分钟采集一次温度数据，查询结果按时间顺序排列。"
          />
          <InfoCard
            title="告警阈值"
            description="温度低于 18°C 或高于 30°C 将被标记为告警状态。"
          />
          <InfoCard
            title="导出格式"
            description="支持 CSV、Excel、JSON 三种格式导出，包含完整数据字段。"
          />
        </div>
      </div>
    </MainLayout>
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
