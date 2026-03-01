# 系统架构设计文档
# 无线温度检测控制系统

---

## 1. 架构概述

### 1.1 设计目标
- **可靠性**：7×24小时稳定运行，故障自恢复
- **实时性**：温度数据秒级采集，控制响应秒级完成
- **可扩展性**：支持多组传感器灵活扩展
- **安全性**：数据传输加密，访问权限控制

### 1.2 架构原则
1. **分层解耦**：各层独立演化，通过标准接口通信
2. **边缘计算**：本地控制逻辑优先，云端增强功能
3. **容错设计**：单点故障不影响整体系统
4. **低功耗**：传感器节点电池续航≥1年

---

## 2. 硬件架构

### 2.1 系统拓扑

```
                                    云端/远程
                                       │
                    ┌──────────────────┼──────────────────┐
                    │         Internet │                  │
                    │                  ▼                  │
                    │            ┌──────────┐            │
                    │            │  云服务器  │            │
                    │            │ (MQTT/HTTP)│            │
                    │            └────┬─────┘            │
                    │                 │ WiFi/4G          │
        ┌───────────┴─────────────────┴───────────────────┴───────────┐
        │                                                             │
        │                      主控制器 (网关)                          │
        │  ┌─────────────────────────────────────────────────────────┐│
        │  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     ││
        │  │  │   MCU核心    │  │   无线通信    │  │   存储模块    │     ││
        │  │  │  ESP32-S3   │  │ WiFi/4G/BLE │  │  SD/Flash   │     ││
        │  │  └─────────────┘  └─────────────┘  └─────────────┘     ││
        │  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     ││
        │  │  │   控制输出    │  │   报警模块    │  │   电源管理    │     ││
        │  │  │ 继电器×4    │  │  蜂鸣器×1   │  │  DC 12V/5V │     ││
        │  │  └─────────────┘  └─────────────┘  └─────────────┘     ││
        │  └─────────────────────────────────────────────────────────┘│
        │                              │                              │
        │         ┌────────────────────┼────────────────────┐         │
        │         │                    │                    │         │
        │    2.4GHz无线              控制线                报警线       │
        │         │                    │                    │         │
        │    ┌────┴────┐         ┌────┴────┐         ┌────┴────┐    │
        │    │         │         │         │         │         │    │
        └────┤ 传感器组  │         │ 水循环泵  │         │  蜂鸣器  ├────┘
             │         │         │         │         │         │
             └────┬────┘         └─────────┘         └─────────┘
                  │
        ┌─────────┼─────────┬─────────┐
        │         │         │         │
    ┌───┴───┐ ┌───┴───┐ ┌───┴───┐ ┌───┴───┐
    │传感器1-1│ │传感器1-2│ │传感器1-3│ │传感器1-4│
    │(DS18B20)│ │(DS18B20)│ │(DS18B20)│ │(DS18B20)│
    └───────┘ └───────┘ └───────┘ └───────┘
```

### 2.2 硬件组件清单

#### 2.2.1 主控制器（网关）

| 组件 | 规格 | 数量 | 说明 |
|------|------|------|------|
| MCU | ESP32-S3-WROOM-1 | 1 | 双核240MHz，WiFi+BLE |
| 通信模块 | SIM800L/Air724 | 1 | 4G Cat.1（选配） |
| 继电器 | 5V光耦隔离 | 4 | 控制水泵、加热器 |
| 蜂鸣器 | 有源蜂鸣器 5V | 1 | 75dB报警 |
| 存储 | MicroSD 32GB | 1 | 本地数据缓存 |
| 电源 | AC-DC 12V/5A | 1 | 主供电 |
| 外壳 | IP65防水盒 | 1 | 户外安装 |

#### 2.2.2 传感器节点（每组4路）

| 组件 | 规格 | 数量 | 说明 |
|------|------|------|------|
| MCU | ESP32-C3或nRF52840 | 1 | 低功耗无线 |
| 温度传感器 | DS18B20 | 4 | ±0.5°C精度 |
| 电池 | 18650 2600mAh | 2 | 并联供电 |
| 电源管理 | TP4056+HT7333 | 1 | 充电+稳压 |
| 外壳 | IP65防水探头 | 4 | 管道绑扎安装 |

### 2.3 硬件接口定义

#### 主控制器接口

```
┌─────────────────────────────────────────────────────┐
│                   主控制器接口定义                     │
├─────────────────────────────────────────────────────┤
│  GPIO 0-3    │  继电器输出  │  水泵、加热器控制        │
│  GPIO 4      │  蜂鸣器     │  PWM控制报警            │
│  GPIO 5-8    │  SPI/I2C   │  扩展接口               │
│  GPIO 9-10   │  UART      │  调试/4G模块            │
│  GPIO 18-19  │  I2S       │  音频扩展               │
│  GPIO 20-21  │  USB       │  程序下载/调试          │
│  ADC1_CH0-3  │  模拟输入   │  电压检测               │
└─────────────────────────────────────────────────────┘
```

---

## 3. 软件架构

### 3.1 嵌入式软件架构（传感器节点）

```
┌─────────────────────────────────────────────────────────────┐
│                      应用层 (Application)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  温度采集任务  │  │  无线通信任务  │  │  电源管理任务  │       │
│  │  (DS18B20)   │  │  (ESP-NOW)   │  │  (Battery)   │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
├─────────────────────────────────────────────────────────────┤
│                      服务层 (Services)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  数据缓存服务  │  │  配置管理服务  │  │  OTA升级服务  │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
├─────────────────────────────────────────────────────────────┤
│                      驱动层 (Drivers)                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  温度传感器驱动 │  │  无线通信驱动  │  │  电源管理驱动  │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
├─────────────────────────────────────────────────────────────┤
│                      硬件抽象层 (HAL)                         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           ESP-IDF / Arduino Core                      │   │
│  └──────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│                      硬件层 (Hardware)                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│  │  ESP32   │  │ DS18B20  │  │  无线模块  │  │  电源模块  │     │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘     │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 嵌入式软件架构（主控制器）

```
┌─────────────────────────────────────────────────────────────┐
│                      应用层 (Application)                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│  │ 控制逻辑  │  │ 数据聚合  │  │ 云端同步  │  │ Web服务  │     │
│  │  引擎    │  │  服务    │  │  服务    │  │  (轻量)  │     │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘     │
├─────────────────────────────────────────────────────────────┤
│                      协议层 (Protocol)                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│  │ 传感器协议 │  │  MQTT   │  │  HTTP   │  │ WebSocket│     │
│  │(ESP-NOW) │  │  Client │  │  Server │  │  Server  │     │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘     │
├─────────────────────────────────────────────────────────────┤
│                      服务层 (Services)                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│  │ 规则引擎  │  │ 告警管理  │  │ 数据存储  │  │ 配置管理  │     │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘     │
├─────────────────────────────────────────────────────────────┤
│                      驱动层 (Drivers)                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│  │ 继电器驱动 │  │ 蜂鸣器驱动 │  │ 无线驱动  │  │ 存储驱动  │     │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘     │
├─────────────────────────────────────────────────────────────┤
│                      硬件抽象层 (HAL)                         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           ESP-IDF / FreeRTOS                          │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### 3.3 应用服务架构（前后端分离）

```
┌─────────────────────────────────────────────────────────────────────┐
│                           前端层 (Web UI)                             │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                    Vite + React + TypeScript                   │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐      │  │
│  │  │ 仪表盘    │  │ 设备管理  │  │ 历史数据  │  │ 系统设置  │      │  │
│  │  │  (SPA)   │  │  (SPA)   │  │  (SPA)   │  │  (SPA)   │      │  │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘      │  │
│  │                                                                │  │
│  │  技术栈: React 18 + TypeScript + Tailwind CSS + Zustand       │  │
│  │  构建工具: Vite (开发服务器 + 生产构建)                        │  │
│  └───────────────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────┤
│                           API 通信层                                  │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                    HTTP REST API + MQTT WebSocket              │  │
│  │  - Axios (HTTP 客户端)                                         │  │
│  │  - MQTT.js (实时数据推送)                                      │  │
│  └───────────────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────┤
│                           后端服务层                                  │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                    Next.js API Routes                          │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐      │  │
│  │  │ 设备管理  │  │ 数据采集  │  │ 控制指令  │  │ 用户管理  │      │  │
│  │  │  API     │  │  API     │  │  API     │  │  API     │      │  │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘      │  │
│  │                                                                │  │
│  │  技术栈: Next.js 14 + TypeScript + Prisma + InfluxDB Client   │  │
│  └───────────────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────┤
│                           消息队列层                                  │
│  ┌─────────────────────────┐  ┌─────────────────────────────────┐  │
│  │     MQTT Broker         │  │        WebSocket Server          │  │
│  │   (Eclipse Mosquitto)   │  │     (实时数据推送)               │  │
│  └─────────────────────────┘  └─────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────┤
│                           数据存储层                                  │
│  ┌─────────────────────────┐  ┌─────────────────────────────────┐  │
│  │    InfluxDB 2.x          │  │      PostgreSQL 15              │  │
│  │    (时序数据 - 温度)      │  │     (关系数据 - 设备/用户)       │  │
│  │    保留策略: 365天        │  │     ORM: Prisma                 │  │
│  └─────────────────────────┘  └─────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘

部署架构:
┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│   浏览器      │  ←──→   │   前端服务    │  ←──→   │   后端服务    │
│  (Vite SPA)  │  HTTP   │  (Vite Dev)  │  HTTP   │ (Next.js)   │
└──────────────┘         └──────────────┘         └──────┬───────┘
                                                         │
                              ┌──────────────────────────┼──────────┐
                              │                          │          │
                         ┌────┴────┐              ┌──────┴─────┐   ┌─┴──────┐
                         │PostgreSQL│              │  InfluxDB  │   │MQTT    │
                         └─────────┘              └────────────┘   └────────┘
```

---

## 4. 通信协议设计

### 4.1 传感器到网关通信（ESP-NOW）

```c
// 数据包格式 (32字节)
typedef struct {
    uint8_t  magic[2];      // 0xAA, 0x55 - 帧头
    uint8_t  version;       // 协议版本
    uint8_t  group_id;      // 组ID (1-4)
    uint8_t  node_id;       // 节点ID (1-4)
    int16_t  temperature[4]; // 4路温度值 (×100, 摄氏度)
    uint8_t  battery;       // 电量百分比
    uint8_t  status;        // 状态位
    uint16_t seq;           // 序列号
    uint32_t timestamp;     // 时间戳
    uint16_t crc16;         // CRC校验
} __attribute__((packed)) SensorDataPacket;
```

### 4.2 网关到云端通信（MQTT）

```yaml
# MQTT Topic 设计
# 设备上报
iot/thermo/{device_id}/telemetry      # 温度遥测数据
iot/thermo/{device_id}/status         # 设备状态
iot/thermo/{device_id}/alarm          # 告警事件

# 云端下发
iot/thermo/{device_id}/command        # 控制指令
iot/thermo/{device_id}/config         # 配置更新
iot/thermo/{device_id}/ota            # OTA升级

# 数据格式 (JSON)
{
  "device_id": "TH001",
  "timestamp": 1708857600,
  "sensors": [
    {"group": 1, "node": 1, "temp": 12.5, "battery": 85},
    {"group": 1, "node": 2, "temp": 12.3, "battery": 83},
    {"group": 1, "node": 3, "temp": 12.6, "battery": 86},
    {"group": 1, "node": 4, "temp": 12.4, "battery": 84}
  ],
  "heater_status": "on",
  "pump_status": "on"
}
```

### 4.3 API接口设计

```yaml
# RESTful API

## 获取实时温度
GET /api/v1/devices/{device_id}/temperatures
Response:
{
  "code": 200,
  "data": {
    "device_id": "TH001",
    "timestamp": "2026-02-25T14:30:00Z",
    "sensors": [
      {"group": 1, "channel": 1, "value": 12.5, "unit": "°C"},
      {"group": 1, "channel": 2, "value": 12.3, "unit": "°C"},
      ...
    ]
  }
}

## 获取历史数据
GET /api/v1/devices/{device_id}/history?start={start}&end={end}&group={group}

## 设置阈值参数
POST /api/v1/devices/{device_id}/thresholds
Body:
{
  "relative_low": 5,      // 相对低温阈值 (°C)
  "absolute_low": 5,      // 绝对低温阈值 (°C)
  "target_temp": 15       // 目标温度 (°C)
}

## 远程控制加热
POST /api/v1/devices/{device_id}/control
Body:
{
  "action": "heater_on",  // heater_on / heater_off / auto
  "duration": 3600        // 持续时间(秒)，0表示永久
}

## 消音
POST /api/v1/devices/{device_id}/mute
Body:
{
  "duration": 300         // 消音持续时间(秒)
}
```

---

## 5. 控制逻辑设计

### 5.1 状态机设计

```
                    ┌──────────────┐
         ┌─────────│   初始化状态   │
         │         │   (INIT)     │
         │         └───────┬──────┘
         │                 │ 系统启动完成
         │                 ▼
         │         ┌──────────────┐
         │         │   监控状态    │◄──────────────────────┐
         │         │  (MONITOR)   │                       │
         │         └───────┬──────┘                       │
         │                 │                              │
         │    ┌────────────┼────────────┐                 │
         │    │            │            │                 │
         │    ▼            ▼            ▼                 │
         │ ┌───────┐  ┌────────┐  ┌──────────┐           │
         │ │相对低温 │  │绝对低温 │  │  正常温度   │           │
         │ │报警状态 │  │加热状态 │  │ (保持在监控) │           │
         │ │(ALARM)│  │(HEATING)│  │           │           │
         │ └───┬───┘  └───┬────┘  └──────────┘           │
         │     │          │                              │
         │     │          │ 温度≥目标                    │
         │     │          ▼                              │
         │     │    ┌──────────┐                         │
         │     │    │ 加热完成  │─────────────────────────┘
         │     │    │(HEATED)  │  返回监控
         │     │    └──────────┘
         │     │
         │     │ 消音/超时
         │     ▼
         │  ┌──────────┐
         └─►│ 报警暂停  │
            │(ALARM_PAUSED)│
            └──────────┘
```

### 5.2 控制算法

```python
class TemperatureController:
    def __init__(self):
        self.relative_threshold = 5    # 相对低温阈值(°C)
        self.absolute_threshold = 5    # 绝对低温阈值(°C)
        self.target_temp = 15          # 目标温度(°C)
        self.hysteresis = 3            # 滞回值(°C)
        
        self.heater_on = False
        self.alarm_on = False
        self.env_temp = 20             # 环境温度(°C)
        
    def update(self, sensor_temps: list):
        """
        主控制逻辑
        sensor_temps: 所有传感器的温度列表
        """
        min_temp = min(sensor_temps)
        
        # 1. 绝对低温检测 - 启动加热
        if min_temp < self.absolute_threshold:
            if not self.heater_on:
                self.start_heating()
                self.log_event("HEATER_START", f"温度{min_temp}°C低于绝对阈值")
        
        # 2. 达到目标温度 - 停止加热
        elif min_temp >= (self.target_temp - self.hysteresis):
            if self.heater_on:
                self.stop_heating()
                self.log_event("HEATER_STOP", f"温度{min_temp}°C达到目标")
        
        # 3. 相对低温检测 - 报警
        if min_temp < (self.env_temp - self.relative_threshold):
            if not self.alarm_on:
                self.start_alarm()
                self.log_event("ALARM_START", f"温度{min_temp}°C低于相对阈值")
        else:
            if self.alarm_on:
                self.stop_alarm()
                
    def start_heating(self):
        self.heater_on = True
        self.control_relay("pump", True)
        self.control_relay("heater", True)
        
    def stop_heating(self):
        self.heater_on = False
        self.control_relay("heater", False)
        # 延迟停止水泵，防止过热
        self.schedule_delayed(lambda: self.control_relay("pump", False), delay=60)
        
    def start_alarm(self):
        self.alarm_on = True
        self.control_buzzer(True)
        self.send_notification("相对低温报警", f"当前温度过低")
        
    def stop_alarm(self):
        self.alarm_on = False
        self.control_buzzer(False)
```

---

## 6. 数据库设计

### 6.1 时序数据表 (InfluxDB)

```sql
-- 温度数据 measurement
temperature_data
  tags:
    - device_id (string)
    - group_id (int)
    - sensor_id (int)
  fields:
    - value (float)       -- 温度值
    - battery (int)       -- 电量百分比
  time: timestamp

-- 控制状态 measurement
control_status
  tags:
    - device_id (string)
  fields:
    - heater_on (boolean)
    - pump_on (boolean)
    - alarm_on (boolean)
    - mode (string)       -- auto / manual
```

### 6.2 关系数据表 (PostgreSQL)

```sql
-- 设备表
CREATE TABLE devices (
    id SERIAL PRIMARY KEY,
    device_id VARCHAR(32) UNIQUE NOT NULL,
    name VARCHAR(100),
    location VARCHAR(200),
    status VARCHAR(20) DEFAULT 'offline',
    created_at TIMESTAMP DEFAULT NOW(),
    last_seen TIMESTAMP
);

-- 传感器配置表
CREATE TABLE sensor_configs (
    id SERIAL PRIMARY KEY,
    device_id VARCHAR(32) REFERENCES devices(device_id),
    group_id INT NOT NULL,
    sensor_id INT NOT NULL,
    name VARCHAR(100),
    location VARCHAR(200),
    enabled BOOLEAN DEFAULT true,
    UNIQUE(device_id, group_id, sensor_id)
);

-- 阈值配置表
CREATE TABLE threshold_configs (
    id SERIAL PRIMARY KEY,
    device_id VARCHAR(32) REFERENCES devices(device_id),
    relative_threshold FLOAT DEFAULT 5.0,
    absolute_threshold FLOAT DEFAULT 5.0,
    target_temp FLOAT DEFAULT 15.0,
    hysteresis FLOAT DEFAULT 3.0,
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 告警记录表
CREATE TABLE alarms (
    id SERIAL PRIMARY KEY,
    device_id VARCHAR(32) REFERENCES devices(device_id),
    type VARCHAR(50),           -- relative_low / absolute_low / offline
    level VARCHAR(20),          -- warning / critical
    message TEXT,
    temp_value FLOAT,
    threshold_value FLOAT,
    acknowledged BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    resolved_at TIMESTAMP
);

-- 操作日志表
CREATE TABLE operation_logs (
    id SERIAL PRIMARY KEY,
    device_id VARCHAR(32),
    user_id INT,
    action VARCHAR(50),
    details JSONB,
    ip_address INET,
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 7. 安全设计

### 7.1 设备安全

| 层面 | 措施 |
|------|------|
| 固件安全 | 代码签名、安全启动、防回滚 |
| 通信安全 | ESP-NOW加密、MQTT TLS 1.3 |
| 接入安全 | 设备证书、白名单机制 |
| 物理安全 | 防拆检测、外壳锁定 |

### 7.2 网络安全

```
┌─────────────────────────────────────────────────────────────┐
│                      网络安全架构                            │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐    WAF    ┌─────────────┐    TLS   ┌─────┐│
│  │   用户端    │◄─────────►│   API网关   │◄────────►│ 后端 ││
│  └─────────────┘           └─────────────┘          └─────┘│
│         │                         │                        │
│         │    JWT认证              │    设备证书认证         │
│         ▼                         ▼                        │
│  ┌─────────────┐           ┌─────────────┐                 │
│  │  身份认证    │           │  设备接入    │                 │
│  │  (OAuth2)   │           │  (X.509)    │                 │
│  └─────────────┘           └─────────────┘                 │
└─────────────────────────────────────────────────────────────┘
```

### 7.3 数据安全

- **传输加密**：所有通信使用TLS 1.3
- **存储加密**：敏感数据AES-256加密存储
- **访问控制**：RBAC权限模型
- **审计日志**：所有操作记录可追溯

---

## 8. 部署架构

### 8.1 本地部署（前后端分离版）

```
┌─────────────────────────────────────────────────────────────┐
│                    本地部署模式                              │
│              (前后端分离，适合局域网部署)                      │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐   │
│  │                 机房服务器 / 工控机                    │   │
│  │                                                     │   │
│  │  ┌──────────────────────────────────────────────┐  │   │
│  │  │   前端服务 (Vite Dev Server / Nginx)          │  │   │
│  │  │   - React SPA                                 │  │   │
│  │  │   - 端口: 3000                                │  │   │
│  │  └──────────────────┬───────────────────────────┘  │   │
│  │                     │ HTTP API / WebSocket         │   │
│  │  ┌──────────────────┴───────────────────────────┐  │   │
│  │  │   后端服务 (Next.js)                          │  │   │
│  │  │   - API Routes                                │  │   │
│  │  │   - 端口: 3001                                │  │   │
│  │  └──────────────────┬───────────────────────────┘  │   │
│  │                     │                             │   │
│  │  ┌──────────┐  ┌────┴──────┐  ┌──────────┐       │   │
│  │  │PostgreSQL│  │ InfluxDB  │  │Mosquitto │       │   │
│  │  │  5432    │  │  8086     │  │  1883    │       │   │
│  │  └──────────┘  └───────────┘  └──────────┘       │   │
│  └─────────────────────────────────────────────────────┘   │
│                           │ WiFi                            │
│                    ┌──────┴──────┐                         │
│                    │  主控制器    │                         │
│                    │  ESP32-S3   │                         │
│                    └──────┬──────┘                         │
│              ┌────────────┼────────────┐                   │
│         ┌────┴────┐  ┌────┴────┐  ┌────┴────┐             │
│         │传感器组1 │  │传感器组2 │  │传感器组3 │             │
│         └─────────┘  └─────────┘  └─────────┘             │
└─────────────────────────────────────────────────────────────┘
```

### 8.2 云端部署（推荐）

```yaml
# docker-compose.yml
version: '3.8'

services:
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl

  api:
    image: thermo-system/api:latest
    environment:
      - DB_HOST=postgres
      - REDIS_HOST=redis
      - MQTT_HOST=emqx
    depends_on:
      - postgres
      - redis
      - emqx

  mqtt:
    image: emqx/emqx:latest
    ports:
      - "1883:1883"
      - "8083:8083"
      - "18083:18083"

  postgres:
    image: postgres:15-alpine
    volumes:
      - pg_data:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: thermo_db
      POSTGRES_USER: thermo
      POSTGRES_PASSWORD: ${DB_PASSWORD}

  influxdb:
    image: influxdb:2.7
    volumes:
      - influx_data:/var/lib/influxdb2

  redis:
    image: redis:7-alpine

  web:
    image: thermo-system/web:latest
    ports:
      - "3000:80"  # Vite 构建的静态文件通过 Nginx 服务

volumes:
  pg_data:
  influx_data:
```

---

## 9. 技术选型总结

| 组件 | 选型 | 理由 |
|------|------|------|
| 主控MCU | ESP32-S3 | 双核WiFi+BLE，成本适中 |
| 传感器节点 | ESP32-C3 | 低功耗，性价比高 |
| 传感器 | DS18B20 | 数字输出，精度±0.5°C |
| 无线协议 | LoRa (SX1276) | 远距离，强穿透力 |
| **后端框架** | **Next.js 14 + TypeScript** | **API Routes, 全类型安全** |
| **前端框架** | **Vite + React 18 + TypeScript** | **快速开发，热更新，现代构建** |
| 时序数据库 | InfluxDB 2.x | 专为时序数据优化 |
| 关系数据库 | PostgreSQL 15 + Prisma | 成熟稳定，ORM便捷 |
| MQTT Broker | Eclipse Mosquitto | 轻量稳定，易于部署 |
| 状态管理 | Zustand | 轻量，TypeScript友好 |
| UI组件库 | Radix UI + Tailwind CSS | 可访问性强，定制灵活 |
| 构建工具 | Vite | 极速冷启动，HMR热更新 |
| 部署 | Docker Compose | 环境一致性，易维护 |

### 前后端分离架构说明

```
┌─────────────────────────────────────────────────────────────────┐
│                        项目结构                                  │
├─────────────────────────────────────────────────────────────────┤
│  iot-home/                                                      │
│  ├── backend/          # Next.js 后端服务 (端口 3001)            │
│  │   ├── src/app/api/  # REST API Routes                       │
│  │   ├── src/lib/db/   # Prisma + InfluxDB 连接                │
│  │   └── docker-compose.yml  # 数据库服务                       │
│  │                                                             │
│  └── web/              # Vite + React 前端 (端口 3000)           │
│      ├── src/          # React 组件和页面                      │
│      ├── src/stores/   # Zustand 状态管理                      │
│      └── vite.config.ts # Vite 配置                            │
└─────────────────────────────────────────────────────────────────┘
```

**为什么选择 Vite + React 而非 Next.js 前端：**
1. **架构清晰**: 前后端完全分离，职责单一
2. **开发体验**: Vite 冷启动快，HMR 即时更新
3. **构建输出**: 纯静态文件，可部署到任何 CDN
4. **技术独立**: 前端可独立迭代，不依赖后端框架升级

---

**文档变更记录**

| 版本 | 日期 | 变更内容 | 作者 |
|------|------|----------|------|
| v1.0.0 | 2026-02-25 | 初始版本 | JZ |
