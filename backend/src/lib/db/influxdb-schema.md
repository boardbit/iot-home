# InfluxDB Schema 设计

## Bucket: temperature_data

### Measurement: temperature_readings

**用途**: 存储温度传感器实时数据

**Tags** (用于索引和查询过滤):
- `device_id` (string): 设备ID,如 "TH001"
- `group_id` (string): 传感器组ID,如 "1", "2", "3", "4"
- `sensor_id` (string): 传感器ID,如 "1", "2", "3", "4"

**Fields** (实际测量值):
- `temperature` (float): 温度值(摄氏度)
- `battery` (integer): 电池电量百分比 (0-100)
- `rssi` (integer): 信号强度 (dBm)

**Time**: 自动时间戳 (纳秒精度)

**示例数据点**:
```
temperature_readings,device_id=TH001,group_id=1,sensor_id=1 temperature=22.5,battery=85,rssi=-45 1708857600000000000
```

### Measurement: control_events

**用途**: 存储控制事件和状态变化

**Tags**:
- `device_id` (string): 设备ID
- `channel` (string): 控制通道,如 "CH3", "CH4", "CH5", "CH6"
- `event_type` (string): 事件类型,如 "alarm_on", "pump_on", "pump_off"

**Fields**:
- `status` (boolean): 控制状态 (true=开, false=关)
- `trigger_temp` (float): 触发温度
- `duration` (integer): 持续时间(秒)

**Time**: 自动时间戳

**示例数据点**:
```
control_events,device_id=TH001,channel=CH4,event_type=pump_on status=true,trigger_temp=21.8 1708857600000000000
```

### Measurement: system_metrics

**用途**: 存储系统性能指标

**Tags**:
- `device_id` (string): 设备ID
- `metric_type` (string): 指标类型,如 "cpu", "memory", "network"

**Fields**:
- `value` (float): 指标值
- `unit` (string): 单位

**Time**: 自动时间戳

## 数据保留策略

- **Bucket**: temperature_data
- **Retention**: 365天
- **Shard Duration**: 7天

## 查询优化建议

1. **使用tags进行过滤** - tags会被索引,查询速度快
2. **合理设计tags基数** - 避免高基数tags(如时间戳)
3. **批量写入** - 使用Point批量构建和写入
4. **时间范围限制** - 查询时始终指定时间范围
5. **使用聚合函数** - mean(), max(), min() 减少数据量

## Flux查询示例

### 查询最近1小时温度数据
```flux
from(bucket: "temperature_data")
  |> range(start: -1h)
  |> filter(fn: (r) => r["_measurement"] == "temperature_readings")
  |> filter(fn: (r) => r["device_id"] == "TH001")
  |> filter(fn: (r) => r["_field"] == "temperature")
```

### 查询24小时平均温度
```flux
from(bucket: "temperature_data")
  |> range(start: -24h)
  |> filter(fn: (r) => r["_measurement"] == "temperature_readings")
  |> filter(fn: (r) => r["device_id"] == "TH001")
  |> filter(fn: (r) => r["_field"] == "temperature")
  |> aggregateWindow(every: 1h, fn: mean)
```
