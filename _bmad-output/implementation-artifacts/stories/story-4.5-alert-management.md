# Story 4.5: 告警管理页面

Status: done

---

## Story

**作为** 系统管理员  
**我希望** 查看和处理告警信息  
**以便** 及时响应异常情况

---

## Acceptance Criteria

基于 Epic 4 Story 4.5 的验收标准:

1. **告警列表**
   - [ ] 显示所有告警（分页）
   - [ ] 按状态筛选（未确认/已确认/已解决）
   - [ ] 按告警类型筛选（相对低温/绝对低温/设备离线）
   - [ ] 按时间范围筛选
   - [ ] 按设备筛选

2. **告警详情**
   - [ ] 显示告警完整信息
   - [ ] 显示触发时的温度值和阈值
   - [ ] 显示告警持续时间
   - [ ] 显示关联设备信息

3. **告警处理**
   - [ ] 确认告警（标记为已确认）
   - [ ] 解决告警（标记为已解决）
   - [ ] 批量确认/解决
   - [ ] 添加处理备注

4. **告警统计**
   - [ ] 按类型统计告警数量
   - [ ] 按设备统计告警数量
   - [ ] 告警趋势图（最近7天/30天）
   - [ ] 平均响应时间统计

5. **告警通知配置**
   - [ ] 配置通知方式（邮件/短信/App推送）
   - [ ] 配置通知联系人
   - [ ] 配置告警级别和通知策略

---

## Tasks / Subtasks

### Task 1: 告警列表页面

- [ ] 创建告警管理页面 `app/alarms/page.tsx`
  ```typescript
  'use client';

  import { useEffect, useState } from 'react';
  import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
  import { Button } from '@/components/ui/button';
  import { Badge } from '@/components/ui/badge';
  import { Checkbox } from '@/components/ui/checkbox';
  import { AlertFilters } from '@/components/alarms/AlertFilters';
  import { AlertStats } from '@/components/alarms/AlertStats';
  import { alarmApi } from '@/services/alarmApi';
  import { Alarm, AlarmType, AlarmLevel } from '@/types';
  import { formatDistanceToNow } from 'date-fns';
  import { zhCN } from 'date-fns/locale';

  export default function AlarmsPage() {
    const [alarms, setAlarms] = useState<Alarm[]>([]);
    const [selectedAlarms, setSelectedAlarms] = useState<number[]>([]);
    const [filters, setFilters] = useState({
      status: 'unacknowledged',
      type: 'all',
      deviceId: 'all',
    });

    useEffect(() => {
      loadAlarms();
    }, [filters]);

    const loadAlarms = async () => {
      const response = await alarmApi.getAlarms(filters);
      setAlarms(response.data.list);
    };

    const handleAcknowledge = async (ids: number[]) => {
      await alarmApi.acknowledgeAlarms(ids);
      loadAlarms();
      setSelectedAlarms([]);
    };

    const getAlertBadge = (type: AlarmType, level: AlarmLevel) => {
      const colors: Record<string, string> = {
        CRITICAL: 'bg-error',
        WARNING: 'bg-warning',
        INFO: 'bg-info',
      };
      
      const labels: Record<string, string> = {
        RELATIVE_LOW: '相对低温',
        ABSOLUTE_LOW: '绝对低温',
        DEVICE_OFFLINE: '设备离线',
        SENSOR_ERROR: '传感器故障',
      };

      return (
        <Badge className={colors[level]}>
          {labels[type] || type}
        </Badge>
      );
    };

    const getStatusBadge = (alarm: Alarm) => {
      if (alarm.resolvedAt) {
        return <Badge variant="outline">已解决</Badge>;
      }
      if (alarm.acknowledged) {
        return <Badge variant="secondary">已确认</Badge>;
      }
      return <Badge className="bg-error animate-pulse">未确认</Badge>;
    };

    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">告警管理</h1>

        <AlertStats />

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>告警列表</CardTitle>
              {selectedAlarms.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAcknowledge(selectedAlarms)}
                  >
                    批量确认 ({selectedAlarms.length})
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <AlertFilters value={filters} onChange={setFilters} />

            <div className="rounded-md border">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="p-4 w-12">
                      <Checkbox
                        checked={
                          selectedAlarms.length === alarms.length && alarms.length > 0
                        }
                        onCheckedChange={(checked) => {
                          setSelectedAlarms(
                            checked ? alarms.map((a) => a.id) : []
                          );
                        }}
                      />
                    </th>
                    <th className="p-4 text-left">告警类型</th>
                    <th className="p-4 text-left">设备</th>
                    <th className="p-4 text-left">温度/阈值</th>
                    <th className="p-4 text-left">时间</th>
                    <th className="p-4 text-left">状态</th>
                    <th className="p-4 text-left">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {alarms.map((alarm) => (
                    <tr key={alarm.id} className="border-b">
                      <td className="p-4">
                        <Checkbox
                          checked={selectedAlarms.includes(alarm.id)}
                          onCheckedChange={(checked) => {
                            setSelectedAlarms((prev) =>
                              checked
                                ? [...prev, alarm.id]
                                : prev.filter((id) => id !== alarm.id)
                            );
                          }}
                        />
                      </td>
                      <td className="p-4">
                        {getAlertBadge(alarm.type, alarm.level)}
                      </td>
                      <td className="p-4">
                        <div className="font-medium">{alarm.device.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {alarm.device.deviceId}
                        </div>
                      </td>
                      <td className="p-4">
                        {alarm.tempValue !== null && (
                          <div>
                            <span className="font-medium">{alarm.tempValue}°C</span>
                            <span className="text-muted-foreground">
                              {' '}/ 阈值 {alarm.thresholdValue}°C
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        <div>{new Date(alarm.createdAt).toLocaleString()}</div>
                        <div className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(alarm.createdAt), {
                            addSuffix: true,
                            locale: zhCN,
                          })}
                        </div>
                      </td>
                      <td className="p-4">{getStatusBadge(alarm)}</td>
                      <td className="p-4">
                        {!alarm.acknowledged && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleAcknowledge([alarm.id])}
                          >
                            确认
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
  ```

### Task 2: 告警统计面板

- [ ] 创建统计组件 `components/alarms/AlertStats.tsx`
  ```typescript
  'use client';

  import { useEffect, useState } from 'react';
  import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
  import { alarmApi } from '@/services/alarmApi';
  import { AlertTriangle, CheckCircle, Clock, TrendingUp } from 'lucide-react';

  interface Stats {
    total: number;
    unacknowledged: number;
    acknowledged: number;
    resolved: number;
    avgResponseTime: number;
  }

  export function AlertStats() {
    const [stats, setStats] = useState<Stats | null>(null);

    useEffect(() => {
      loadStats();
    }, []);

    const loadStats = async () => {
      const response = await alarmApi.getStats();
      setStats(response.data);
    };

    if (!stats) return null;

    const statCards = [
      {
        title: '未确认告警',
        value: stats.unacknowledged,
        icon: AlertTriangle,
        color: 'text-error',
        bgColor: 'bg-error/10',
      },
      {
        title: '已确认告警',
        value: stats.acknowledged,
        icon: CheckCircle,
        color: 'text-warning',
        bgColor: 'bg-warning/10',
      },
      {
        title: '已解决告警',
        value: stats.resolved,
        icon: Clock,
        color: 'text-success',
        bgColor: 'bg-success/10',
      },
      {
        title: '平均响应时间',
        value: `${stats.avgResponseTime}分钟`,
        icon: TrendingUp,
        color: 'text-primary',
        bgColor: 'bg-primary/10',
      },
    ];

    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.title}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{card.title}</p>
                    <p className="text-2xl font-bold">{card.value}</p>
                  </div>
                  <div className={`p-3 rounded-full ${card.bgColor}`}>
                    <Icon className={`h-5 w-5 ${card.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  }
  ```

---

## Dev Notes

### 前置 Story 依赖

**Story 4.1: Web前端框架搭建**
- ✅ Next.js 14 + TypeScript
- ✅ Radix UI 组件库

**Story 3.5: MQTT消息处理服务**
- ✅ 告警生成逻辑
- ✅ 告警查询 API

### API 集成

```typescript
// 告警服务
const alarmApi = {
  getAlarms: (filters: AlertFilters) => 
    api.get('/v1/alarms', { params: filters }),
  
  acknowledgeAlarms: (ids: number[]) => 
    api.post('/v1/alarms/acknowledge', { ids }),
  
  resolveAlarms: (ids: number[]) => 
    api.post('/v1/alarms/resolve', { ids }),
  
  getStats: () => 
    api.get('/v1/alarms/stats'),
};
```

### References

- **[Source: _bmad-output/planning-artifacts/epics-and-stories.md#Epic-4-Story-4.5]**
- **[Source: _bmad-output/planning-artifacts/ux-design-specification.md]**

---

**Story 状态:** ready-for-dev

**创建时间:** 2026-02-27
