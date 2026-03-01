# Story 1.3: 硬件组装与调试

---

## 基本信息

| 属性 | 值 |
|------|-----|
| Story ID | 1.3 |
| 所属Epic | Epic 1: 硬件原型开发 |
| 优先级 | P0 |
| 预估工时 | 32小时 |
| 状态 | 待开始 |

---

## 用户故事

**作为** 硬件工程师  
**我希望** 组装完整的硬件原型系统  
**以便** 验证硬件设计的正确性，特别是LoRa无线通信模块的功能

---

## 验收标准

- [ ] 完成2个传感器节点组装（含LoRa模块RFM95W）
- [ ] 完成1个主控制器组装（含LoRa模块RFM95W）
- [ ] 完成LoRa 470MHz频段通信测试
- [ ] 完成DS18B20温度传感器接线与测试
- [ ] 完成4路继电器控制测试
- [ ] 完成蜂鸣器报警测试
- [ ] 完成功耗测试（传感器节点续航>1年）
- [ ] 完成通信距离测试（空旷环境>500米）

---

## 硬件清单

### 传感器节点（2套）

| 序号 | 器件 | 型号 | 数量/套 | 备注 |
|------|------|------|---------|------|
| 1 | PCB板 | 传感器节点V1.0 | 1 | 已打样 |
| 2 | MCU模块 | ESP32-C3-WROOM-02 | 1 | 主控 |
| 3 | LoRa模块 | RFM95W (SX1276) | 1 | 470MHz频段 |
| 4 | 弹簧天线 | 470MHz专用 | 1 | 焊接型 |
| 5 | DS18B20探头 | 防水型1米线 | 4 | 温度传感器 |
| 6 | 18650电池 | 2600mAh | 2 | 并联供电 |
| 7 | 电池座 | 18650卧式 | 2 | |
| 8 | TP4056模块 | 带保护 | 1 | 充电管理 |
| 9 | HT7333 | SOT-89 | 1 | 3.3V稳压 |
| 10 | MicroUSB座 | 5P贴片 | 1 | 充电接口 |
| 11 | 电源开关 | 拨动开关 | 1 | |
| 12 | LED | 3mm红/绿 | 2 | 状态指示 |
| 13 | 电阻电容 | 0402/0603 | 若干 | |
| 14 | 排针/端子 | 2.54mm | 若干 | |

### 主控制器（1套）

| 序号 | 器件 | 型号 | 数量 | 备注 |
|------|------|------|------|------|
| 1 | PCB板 | 主控制器V1.0 | 1 | 已打样 |
| 2 | MCU模块 | ESP32-S3-WROOM-1 | 1 | 双核主控 |
| 3 | LoRa模块 | RFM95W (SX1276) | 1 | 470MHz频段 |
| 4 | 弹簧天线 | 470MHz专用 | 1 | 焊接型 |
| 5 | 4G模块 | Air724UG | 1 | 选配，云端通信 |
| 6 | 继电器 | SRD-05VDC-SL-C | 4 | 控制输出 |
| 7 | 光耦 | PC817 | 4 | 隔离驱动 |
| 8 | 三极管 | S8050 | 4 | 继电器驱动 |
| 9 | 蜂鸣器 | 有源5V | 1 | 报警 |
| 10 | LM2596 | TO-263 | 1 | DC-DC降压 |
| 11 | AMS1117-3.3 | SOT-223 | 1 | 3.3V稳压 |
| 12 | MicroSD卡座 | 自弹式 | 1 | 数据存储 |
| 13 | 接线端子 | KF301-2P/3P | 若干 | 外部接线 |
| 14 | 电源接口 | DC-005 | 1 | 12V输入 |
| 15 | LED | 3mm | 4 | 状态指示 |
| 16 | 电阻电容 | 0402/0603 | 若干 | |
| 17 | 散热片 | TO-220 | 1 | LM2596散热 |

---

## LoRa模块接口定义

### RFM95W引脚连接（传感器节点 ESP32-C3）

```
RFM95W          ESP32-C3
┌─────────┐    ┌─────────┐
│  VCC    │───►│  3.3V   │
│  GND    │───►│  GND    │
│  MISO   │───►│  GPIO2  │
│  MOSI   │◄───│  GPIO3  │
│  SCK    │◄───│  GPIO4  │
│  NSS    │◄───│  GPIO5  │
│  RST    │◄───│  GPIO6  │
│  DIO0   │───►│  GPIO7  │  // 中断引脚
└─────────┘    └─────────┘
```

### RFM95W引脚连接（主控制器 ESP32-S3）

```
RFM95W          ESP32-S3
┌─────────┐    ┌─────────┐
│  VCC    │───►│  3.3V   │
│  GND    │───►│  GND    │
│  MISO   │───►│  GPIO13 │
│  MOSI   │◄───│  GPIO11 │
│  SCK    │◄───│  GPIO12 │
│  NSS    │◄───│  GPIO10 │
│  RST    │◄───│  GPIO14 │
│  DIO0   │───►│  GPIO21 │  // 中断引脚
└─────────┘    └─────────┘
```

---

## 组装流程

### 第一阶段：传感器节点组装（每套6小时）

#### Step 1: 贴片元件焊接（2小时）

**焊接顺序**：
1. 电阻、电容（0402/0603）
2. 稳压芯片（HT7333）
3. 充电管理芯片（TP4056）
4. MicroUSB座
5. ESP32-C3模块（注意方向）
6. RFM95W模块（注意引脚对齐）

**LoRa模块焊接注意事项**：
```
□ RFM95W模块引脚间距2.54mm，注意对齐
□ 天线焊盘需要先上锡，再焊接弹簧天线
□ 模块底部GND焊盘需要良好接地
□ 焊接温度不超过350°C，时间<3秒/引脚
```

**检查项**：
- [ ] 无短路、虚焊
- [ ] 元件方向正确
- [ ] 天线焊接牢固
- [ ] 3.3V输出正常

#### Step 2: 插件元件安装（1.5小时）

1. 电池座焊接
2. 排针/端子焊接
3. DS18B20探头接线
   - 红线→VCC
   - 黑线→GND
   - 黄线→DATA
4. 弹簧天线焊接
   - 垂直于PCB板面
   - 焊点饱满，无冷焊

#### Step 3: 初始测试（2.5小时）

**电源测试**：
```
测试项：
□ 空载电压：3.3V ± 0.1V
□ 充电功能：TP4056指示灯正常（红充绿满）
□ 静态电流：<50μA（深度睡眠）
□ LoRa模块工作电流：<15mA（接收模式）
□ 发射电流峰值：<120mA（20dBm输出）
```

**MCU测试**：
```
测试项：
□ USB连接电脑识别
□ 能进入下载模式
□ 能运行测试程序
□ SPI通信正常（连接LoRa模块）
□ GPIO中断正常（DIO0引脚）
```

**LoRa模块测试**：
```cpp
// LoRa初始化测试代码
#include <SPI.h>
#include <LoRa.h>

#define LORA_SS    5
#define LORA_RST   6
#define LORA_DIO0  7

void setup() {
    Serial.begin(115200);
    
    LoRa.setPins(LORA_SS, LORA_RST, LORA_DIO0);
    
    if (!LoRa.begin(470E6)) {  // 470MHz
        Serial.println("LoRa init failed!");
        while(1);
    }
    
    Serial.println("LoRa init success!");
    Serial.print("Frequency: ");
    Serial.println(LoRa.getFrequency());
}
```

### 第二阶段：主控制器组装（10小时）

#### Step 1: 贴片元件焊接（5小时）

**分区焊接**：
1. 电源区域（LM2596、AMS1117、大电容）
2. MCU区域（ESP32-S3模块）
3. LoRa通信区域（RFM95W模块）
4. 4G通信区域（模块座、SIM卡座）
5. 控制区域（光耦、三极管、继电器）
6. 接口区域（端子、USB、SD卡座）

**LoRa模块安装**：
```
注意事项：
□ 与传感器节点使用相同型号的RFM95W
□ 天线方向与传感器节点保持一致
□ DIO0中断引脚连接到ESP32-S3 GPIO21
□ 确保SPI信号线长度尽量短
```

#### Step 2: 插件元件安装（2.5小时）

1. 继电器插入并焊接
2. 接线端子焊接
3. 蜂鸣器焊接（注意极性）
4. DC电源座焊接
5. 散热片安装（LM2596）
6. 弹簧天线焊接

#### Step 3: 初始测试（2.5小时）

**电源测试**：
```
测试项：
□ 输入电压：9-24V范围
□ 5V输出：5.0V ± 0.2V（继电器供电）
□ 3.3V输出：3.3V ± 0.1V（MCU/LoRa供电）
□ LoRa模块供电正常
```

**MCU测试**：
```
测试项：
□ USB连接识别
□ 下载程序正常
□ WiFi扫描正常
□ SPI通信正常
```

---

## 联合调试流程

### LoRa通信测试

#### 测试1：基础通信测试（4小时）

**测试环境**：
- 1个主控制器（接收端）
- 1个传感器节点（发送端）
- 距离：10米、100米、500米
- 频段：470MHz（中国免执照频段）

**测试程序 - 传感器节点（发送端）**：
```cpp
#include <SPI.h>
#include <LoRa.h>

#define LORA_SS    5
#define LORA_RST   6
#define LORA_DIO0  7

// 数据包格式
struct SensorPacket {
    uint8_t magic[2] = {0xAA, 0x55};
    uint8_t group_id = 1;
    uint8_t node_id = 1;
    int16_t temperatures[4];
    uint8_t battery;
    uint16_t crc;
} __attribute__((packed));

void setup() {
    Serial.begin(115200);
    
    LoRa.setPins(LORA_SS, LORA_RST, LORA_DIO0);
    if (!LoRa.begin(470E6)) {
        Serial.println("LoRa init failed!");
        while(1);
    }
    
    // 配置LoRa参数
    LoRa.setSpreadingFactor(7);      // SF7
    LoRa.setSignalBandwidth(125E3);  // 125kHz
    LoRa.setCodingRate4(5);          // 4/5
    LoRa.setTxPower(20);             // 20dBm
    
    Serial.println("Sensor node ready");
}

void loop() {
    SensorPacket pkt;
    pkt.temperatures[0] = 2500;  // 25.00°C
    pkt.temperatures[1] = 2520;  // 25.20°C
    pkt.temperatures[2] = 2480;  // 24.80°C
    pkt.temperatures[3] = 2510;  // 25.10°C
    pkt.battery = 85;
    pkt.crc = calculateCRC16((uint8_t*)&pkt, sizeof(pkt)-2);
    
    LoRa.beginPacket();
    LoRa.write((uint8_t*)&pkt, sizeof(pkt));
    LoRa.endPacket();
    
    Serial.println("Packet sent");
    delay(5000);
}
```

**测试程序 - 主控制器（接收端）**：
```cpp
#include <SPI.h>
#include <LoRa.h>

#define LORA_SS    10
#define LORA_RST   14
#define LORA_DIO0  21

void setup() {
    Serial.begin(115200);
    
    LoRa.setPins(LORA_SS, LORA_RST, LORA_DIO0);
    if (!LoRa.begin(470E6)) {
        Serial.println("LoRa init failed!");
        while(1);
    }
    
    LoRa.setSpreadingFactor(7);
    LoRa.setSignalBandwidth(125E3);
    LoRa.setCodingRate4(5);
    
    Serial.println("Gateway ready");
}

void loop() {
    int packetSize = LoRa.parsePacket();
    if (packetSize) {
        uint8_t buf[32];
        int len = 0;
        while (LoRa.available() && len < sizeof(buf)) {
            buf[len++] = LoRa.read();
        }
        
        Serial.print("Received packet, RSSI: ");
        Serial.print(LoRa.packetRssi());
        Serial.print(", SNR: ");
        Serial.println(LoRa.packetSnr());
    }
}
```

**测试项**：
- [ ] 10米距离通信正常，RSSI > -50dBm
- [ ] 100米距离通信正常，RSSI > -80dBm
- [ ] 500米空旷距离通信正常，RSSI > -100dBm
- [ ] 有1堵墙时通信正常
- [ ] 丢包率<5%

#### 测试2：继电器控制测试（2小时）

**测试程序**：
```cpp
// 继电器测试
#define RELAY1_PIN  0
#define RELAY2_PIN  1
#define RELAY3_PIN  2
#define RELAY4_PIN  3

const int RELAY_PINS[] = {RELAY1_PIN, RELAY2_PIN, RELAY3_PIN, RELAY4_PIN};

void setup() {
    for (int i = 0; i < 4; i++) {
        pinMode(RELAY_PINS[i], OUTPUT);
        digitalWrite(RELAY_PINS[i], LOW);
    }
}

void loop() {
    // 轮流切换继电器
    for (int i = 0; i < 4; i++) {
        digitalWrite(RELAY_PINS[i], HIGH);
        delay(500);
        digitalWrite(RELAY_PINS[i], LOW);
        delay(500);
    }
}
```

**测试项**：
- [ ] 4路继电器都能正常动作
- [ ] 触点导通电阻<0.1Ω
- [ ] 继电器动作声音正常
- [ ] 无粘连现象
- [ ] 光耦隔离正常

#### 测试3：蜂鸣器测试（1小时）

**测试项**：
- [ ] 不同频率声音正常
- [ ] 音量足够（>75dB）
- [ ] PWM控制正常

### 功耗测试

#### 传感器节点功耗测试

**测试设备**：万用表/电流表

**测试项**：
```
测试条件：
1. 深度睡眠模式
   - 测量电流：<20μA ✓
   
2. 温度采集瞬间
   - 测量电流峰值：<15mA ✓
   
3. LoRa发送瞬间（20dBm）
   - 测量电流峰值：<120mA ✓
   
4. 平均功耗（30秒间隔）
   - 计算平均电流：<100μA ✓
```

**续航计算**：
```
电池容量：5200mAh
平均电流：100μA = 0.1mA
续航时间：5200 / 0.1 = 52000小时 ≈ 2166天 ≈ 5.9年 ✓
```

#### 主控制器功耗测试

**测试项**：
```
1. 待机模式（无4G，LoRa接收）
   - 测量电流：<150mA
   
2. 正常工作（WiFi连接）
   - 测量电流：约200mA
   
3. 4G通信峰值
   - 测量电流峰值：<2A
   
4. 继电器动作时
   - 每路增加约70mA
```

---

## 问题排查指南

### 常见问题

| 问题现象 | 可能原因 | 解决方案 |
|----------|----------|----------|
| 无法上电 | 电池没电/反接 | 检查电池电压和极性 |
| MCU不工作 | 电源电压不对 | 测量3.3V电压 |
| 无法下载程序 | Boot引脚电平 | 检查GPIO0是否拉低 |
| LoRa初始化失败 | SPI连接问题 | 检查SPI引脚连接 |
| LoRa无法通信 | 频率不一致 | 检查双方都配置470MHz |
| LoRa通信距离短 | 天线问题 | 检查天线焊接，更换天线位置 |
| LoRa丢包率高 | 干扰/参数不匹配 | 调整SF和带宽参数 |
| 继电器不动作 | 驱动电流不足 | 检查三极管和光耦 |
| 蜂鸣器不响 | 极性接反 | 检查蜂鸣器极性 |
| 功耗过高 | 未进入睡眠 | 检查睡眠代码 |

### LoRa调试技巧

```cpp
// 获取LoRa信号质量
void printLoRaStats() {
    Serial.print("RSSI: ");
    Serial.print(LoRa.packetRssi());  // 接收信号强度
    Serial.print(" dBm, SNR: ");
    Serial.print(LoRa.packetSnr());   // 信噪比
    Serial.println(" dB");
}

// 调整LoRa参数以优化通信
void optimizeLoRaForRange() {
    // 远距离模式
    LoRa.setSpreadingFactor(12);     // SF12 - 最远距离
    LoRa.setSignalBandwidth(125E3);  // 125kHz
    LoRa.setCodingRate4(8);          // 4/8 - 最强纠错
    
    // 或者平衡模式
    LoRa.setSpreadingFactor(7);      // SF7 - 平衡
    LoRa.setSignalBandwidth(125E3);
    LoRa.setCodingRate4(5);
}
```

---

## 文档交付

### 交付物清单

- [ ] 组装好的传感器节点 × 2
- [ ] 组装好的主控制器 × 1
- [ ] LoRa通信测试报告
- [ ] 硬件测试报告
- [ ] 问题记录及解决方案
- [ ] 硬件BOM清单

### 测试报告模板

```markdown
# 硬件测试报告

## 测试对象
- 传感器节点：SN001, SN002
- 主控制器：GW001

## 测试项目
1. 电源测试 - 通过/不通过
2. LoRa通信测试 - 通过/不通过
3. 继电器控制测试 - 通过/不通过
4. 功耗测试 - 通过/不通过

## LoRa通信测试结果
| 距离 | RSSI | SNR | 丢包率 | 结果 |
|------|------|-----|--------|------|
| 10m  |      |     |        |      |
| 100m |      |     |        |      |
| 500m |      |     |        |      |

## 问题记录
| 序号 | 问题描述 | 解决方案 | 状态 |

## 测试结论
□ 合格，可以进入下一阶段
□ 不合格，需返工
```

---

## 任务拆分

| 子任务 | 工时 | 负责人 |
|--------|------|--------|
| 传感器节点组装 ×2 | 12h | |
| 主控制器组装 | 10h | |
| LoRa通信测试 | 6h | |
| 继电器/蜂鸣器测试 | 2h | |
| 功耗测试 | 2h | |
| 文档整理 | 2h | |

---

## 依赖关系

**前置依赖**：
- Story 1.1: 传感器节点硬件设计
- Story 1.2: 主控制器硬件设计

**后续依赖**：
- Story 2.1: 传感器节点固件 - 温度采集
- Story 2.2: 传感器节点固件 - LoRa无线通信
- Story 2.3: 主控制器固件 - 数据接收

---

## Dev Notes

### LoRa技术选型说明

**为什么选择LoRa（RFM95W/SX1276）？**

| 协议 | 传输距离 | 功耗 | 复杂度 | 适用场景 |
|------|----------|------|--------|----------|
| LoRa | 2-5km | 极低 | 中等 | 远距离、低功耗 |
| ESP-NOW | 100m | 低 | 简单 | 短距离、低延迟 |
| WiFi | 50m | 高 | 复杂 | 高速数据传输 |
| Bluetooth | 10m | 中 | 中等 | 短距离、手机连接 |

本项目选用LoRa，因为：
1. **传输距离远**：470MHz频段穿透力强，适合工业场景
2. **功耗极低**：适合电池供电的传感器节点
3. **免执照频段**：470MHz在中国属于免执照ISM频段
4. **抗干扰强**：扩频技术，适合复杂电磁环境

### 470MHz频段配置

```cpp
// 中国470MHz频段配置（免执照）
#define LORA_FREQUENCY 470E6  // 470 MHz

// 推荐参数配置
// 平衡模式（默认）
LoRa.setSpreadingFactor(7);      // SF7
LoRa.setSignalBandwidth(125E3);  // 125 kHz
LoRa.setCodingRate4(5);          // 4/5
LoRa.setTxPower(20);             // 20 dBm (100mW)

// 远距离模式
LoRa.setSpreadingFactor(12);     // SF12
LoRa.setSignalBandwidth(125E3);  // 125 kHz
LoRa.setCodingRate4(8);          // 4/8
```

### 天线选择

- **类型**：470MHz弹簧天线
- **长度**：约16cm（λ/4）
- **安装**：垂直于PCB板面
- **阻抗**：50Ω匹配

---

## 参考资料

- [architecture.md](../../planning-artifacts/architecture.md) - 系统架构设计
- [RFM95W Datasheet](https://www.hoperf.com/modules/lora/RFM95W.html)
- [SX1276 Datasheet](https://www.semtech.com/products/wireless-rf/lora-transceivers/sx1276)

---

## 变更记录

| 版本 | 日期 | 变更内容 | 作者 |
|------|------|----------|------|
| v1.0.0 | 2026-02-25 | 初始版本 | JZ |
| v2.0.0 | 2026-02-27 | 更新为LoRa无线方案（RFM95W 470MHz） | JZ |
