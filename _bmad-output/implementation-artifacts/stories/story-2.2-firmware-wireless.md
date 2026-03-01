# Story 2.2: 传感器节点固件 - LoRa无线通信

---

## 基本信息

| 属性 | 值 |
|------|-----|
| Story ID | 2.2 |
| 所属Epic | Epic 2: 嵌入式固件开发 |
| 优先级 | P0 |
| 预估工时 | 32小时 |
| 状态 | 待开始 |

---

## 用户故事

**作为** 嵌入式开发工程师  
**我希望** 实现传感器节点的LoRa无线数据传输  
**以便** 将温度数据可靠地发送到主控制器（网关）

---

## 验收标准

- [ ] 实现LoRa（RFM95W/SX1276）驱动
- [ ] 配置470MHz频段通信
- [ ] 数据包格式符合协议规范
- [ ] 传输距离≥500米（空旷环境）
- [ ] 实现数据重传机制（丢包率<5%）
- [ ] 实现节点注册与心跳机制
- [ ] 支持自适应发射功率
- [ ] 实现低功耗发送模式

---

## 技术方案

### 为什么选择LoRa？

| 协议 | 传输距离 | 功耗 | 复杂度 | 适用场景 |
|------|----------|------|--------|----------|
| LoRa | 2-5km | 极低 | 中等 | 远距离、低功耗 |
| ESP-NOW | 100m | 低 | 简单 | 短距离、低延迟 |
| WiFi | 50m | 高 | 复杂 | 高速数据传输 |
| Zigbee | 100m | 低 | 中等 | 组网应用 |

本项目选用LoRa（RFM95W/SX1276），因为：
1. **传输距离远**：470MHz频段穿透力强，适合工业场景
2. **功耗极低**：适合电池供电的传感器节点，续航可达数年
3. **免执照频段**：470MHz在中国属于免执照ISM频段
4. **抗干扰强**：扩频技术（CSS），适合复杂电磁环境
5. **成本适中**：RFM95W模块价格低廉，易于采购

### LoRa参数配置

```cpp
// 470MHz频段配置（中国免执照）
#define LORA_FREQUENCY      470E6   // 470 MHz
#define LORA_BANDWIDTH      125E3   // 125 kHz
#define LORA_SPREADING_F    7       // SF7 (默认平衡模式)
#define LORA_CODING_RATE    5       // 4/5
#define LORA_TX_POWER       17      // 17 dBm (默认)
#define LORA_TX_POWER_MAX   20      // 20 dBm (最大)
#define LORA_PREAMBLE_LEN   8       // 前导码长度
```

### 数据包格式

```c
// 传感器数据包 (32字节)
typedef struct __attribute__((packed)) {
    uint8_t  magic[2];        // 0xAA, 0x55 - 帧头
    uint8_t  version;         // 协议版本: 0x01
    uint8_t  group_id;        // 组ID (1-4)
    uint8_t  node_id;         // 节点ID (1-4)
    int16_t  temperatures[4]; // 4路温度值 (×100, 摄氏度)
    uint8_t  battery;         // 电量百分比 (0-100)
    uint8_t  status;          // 状态位
    uint16_t seq;             // 序列号
    uint32_t timestamp;       // 时间戳 (秒)
    uint16_t crc16;           // CRC16校验 (CCITT)
} sensor_data_packet_t;

// 状态位定义
#define STATUS_OK           0x00
#define STATUS_LOW_BAT      0x01
#define STATUS_SENSOR_ERR   0x02
#define STATUS_LORA_ERR     0x04

// 注册请求包 (16字节)
typedef struct __attribute__((packed)) {
    uint8_t  magic[2];        // 0xBB, 0x66 - 帧头
    uint8_t  type;            // 0x01 = 注册请求
    uint8_t  group_id;
    uint8_t  node_id;
    uint8_t  hw_version;      // 硬件版本
    uint8_t  fw_version;      // 固件版本
    uint8_t  reserved[6];
    uint16_t crc16;
} register_request_t;

// 心跳包 (8字节)
typedef struct __attribute__((packed)) {
    uint8_t  magic[2];        // 0xCC, 0x77 - 帧头
    uint8_t  type;            // 0x02 = 心跳
    uint8_t  group_id;
    uint8_t  node_id;
    uint8_t  status;
    uint16_t crc16;
} heartbeat_packet_t;
```

### 通信流程

```
传感器节点                    主控制器（网关）
    │                              │
    │──── 注册请求 ───────────────►│
    │    (上电/重启后)              │
    │                              │
    │◄─── 注册确认 ────────────────│
    │    (包含网关ID和配置)          │
    │                              │
    ╞══════════════════════════════╡
    │         正常工作模式           │
    │                              │
    │──── 传感器数据 ─────────────►│
    │    (定时发送)                 │
    │                              │
    │◄─── ACK确认 ─────────────────│
    │    (可选，用于可靠传输)         │
    │                              │
    │──── 心跳包 ─────────────────►│
    │    (每5分钟)                  │
    │                              │
```

---

## 代码实现

### 文件结构

```
sensor-firmware/
├── include/
│   ├── lora_driver.h
│   ├── wireless_comm.h
│   └── protocol.h
├── src/
│   ├── lora_driver.c
│   ├── wireless_comm.c
│   └── protocol.c
└── platformio.ini
```

### lora_driver.h

```c
#ifndef LORA_DRIVER_H
#define LORA_DRIVER_H

#include <stdint.h>
#include <stdbool.h>

// LoRa模块引脚定义 (ESP32-C3)
#define LORA_SS_PIN         5
#define LORA_RST_PIN        6
#define LORA_DIO0_PIN       7

// LoRa配置参数
typedef struct {
    uint32_t frequency;      // 频率 (Hz)
    uint8_t  spreadingFactor; // SF7-SF12
    uint32_t bandwidth;      // 带宽 (Hz)
    uint8_t  codingRate;     // 4/5, 4/6, 4/7, 4/8
    uint8_t  txPower;        // 发射功率 (dBm)
    uint8_t  preambleLen;    // 前导码长度
} lora_config_t;

// LoRa初始化
bool lora_init(const lora_config_t *config);

// 发送数据
bool lora_send(const uint8_t *data, uint8_t len);

// 接收数据（非阻塞）
int lora_receive(uint8_t *buf, uint8_t max_len, uint32_t timeout_ms);

// 设置发射功率
void lora_set_tx_power(uint8_t power);

// 进入睡眠模式
void lora_sleep(void);

// 唤醒
void lora_wake(void);

// 获取信号强度 (RSSI)
int16_t lora_get_rssi(void);

// 获取信噪比 (SNR)
float lora_get_snr(void);

// 检查发送完成
bool lora_is_tx_done(void);

// 检查接收完成
bool lora_is_rx_done(void);

#endif
```

### lora_driver.c

```c
#include "lora_driver.h"
#include "driver/spi_master.h"
#include "driver/gpio.h"
#include "esp_log.h"
#include "string.h"

static const char *TAG = "LORA";

// SX1276寄存器定义
#define REG_FIFO               0x00
#define REG_OP_MODE            0x01
#define REG_FRF_MSB            0x06
#define REG_FRF_MID            0x07
#define REG_FRF_LSB            0x08
#define REG_PA_CONFIG          0x09
#define REG_PA_RAMP            0x0A
#define REG_OCP                0x0B
#define REG_LNA                0x0C
#define REG_FIFO_ADDR_PTR      0x0D
#define REG_FIFO_TX_BASE_ADDR  0x0E
#define REG_FIFO_RX_BASE_ADDR  0x0F
#define REG_FIFO_RX_CURR_ADDR  0x10
#define REG_IRQ_FLAGS          0x12
#define REG_RX_NB_BYTES        0x13
#define REG_PKT_SNR_VALUE      0x19
#define REG_PKT_RSSI_VALUE     0x1A
#define REG_MODEM_CONFIG_1     0x1D
#define REG_MODEM_CONFIG_2     0x1E
#define REG_SYMB_TIMEOUT_LSB   0x1F
#define REG_PREAMBLE_MSB       0x20
#define REG_PREAMBLE_LSB       0x21
#define REG_PAYLOAD_LENGTH     0x22
#define REG_MODEM_CONFIG_3     0x26
#define REG_RSSI_WIDEBAND      0x2C
#define REG_DETECTION_OPTIMIZE 0x31
#define REG_DETECTION_THRESHOLD 0x37
#define REG_SYNC_WORD          0x39
#define REG_DIO_MAPPING_1      0x40
#define REG_VERSION            0x42

// 工作模式
#define MODE_SLEEP             0x00
#define MODE_STDBY             0x01
#define MODE_TX                0x03
#define MODE_RX_CONTINUOUS     0x05
#define MODE_RX_SINGLE         0x06

static spi_device_handle_t spi_handle;
static lora_config_t current_config;
static int16_t last_rssi = 0;
static float last_snr = 0;

// SPI读写寄存器
static uint8_t lora_read_reg(uint8_t reg) {
    uint8_t tx_data[2] = {reg & 0x7F, 0xFF};
    uint8_t rx_data[2] = {0};
    
    spi_transaction_t trans = {
        .length = 16,
        .tx_buffer = tx_data,
        .rx_buffer = rx_data,
    };
    
    gpio_set_level(LORA_SS_PIN, 0);
    spi_device_transmit(spi_handle, &trans);
    gpio_set_level(LORA_SS_PIN, 1);
    
    return rx_data[1];
}

static void lora_write_reg(uint8_t reg, uint8_t val) {
    uint8_t tx_data[2] = {reg | 0x80, val};
    
    spi_transaction_t trans = {
        .length = 16,
        .tx_buffer = tx_data,
    };
    
    gpio_set_level(LORA_SS_PIN, 0);
    spi_device_transmit(spi_handle, &trans);
    gpio_set_level(LORA_SS_PIN, 1);
}

// 设置频率
static void lora_set_frequency(uint32_t freq) {
    uint64_t frf = ((uint64_t)freq << 19) / 32000000;
    
    lora_write_reg(REG_FRF_MSB, (uint8_t)(frf >> 16));
    lora_write_reg(REG_FRF_MID, (uint8_t)(frf >> 8));
    lora_write_reg(REG_FRF_LSB, (uint8_t)(frf));
}

// 设置带宽和扩频因子
static void lora_set_signal_bandwidth(uint32_t bw) {
    uint8_t config1 = lora_read_reg(REG_MODEM_CONFIG_1);
    config1 &= 0x0F;  // 清除带宽位
    
    if (bw <= 7800) config1 |= 0x00;
    else if (bw <= 10400) config1 |= 0x10;
    else if (bw <= 15600) config1 |= 0x20;
    else if (bw <= 20800) config1 |= 0x30;
    else if (bw <= 31250) config1 |= 0x40;
    else if (bw <= 41700) config1 |= 0x50;
    else if (bw <= 62500) config1 |= 0x60;
    else if (bw <= 125000) config1 |= 0x70;
    else if (bw <= 250000) config1 |= 0x80;
    else config1 |= 0x90;  // 500kHz
    
    lora_write_reg(REG_MODEM_CONFIG_1, config1);
}

static void lora_set_spreading_factor(uint8_t sf) {
    if (sf < 6) sf = 6;
    if (sf > 12) sf = 12;
    
    uint8_t config2 = lora_read_reg(REG_MODEM_CONFIG_2);
    config2 = (config2 & 0x0F) | ((sf << 4) & 0xF0);
    lora_write_reg(REG_MODEM_CONFIG_2, config2);
    
    // 根据SF调整检测优化
    if (sf == 6) {
        lora_write_reg(REG_DETECTION_OPTIMIZE, 0xC5);
        lora_write_reg(REG_DETECTION_THRESHOLD, 0x0C);
    } else {
        lora_write_reg(REG_DETECTION_OPTIMIZE, 0xC3);
        lora_write_reg(REG_DETECTION_THRESHOLD, 0x0A);
    }
}

static void lora_set_coding_rate(uint8_t cr) {
    if (cr < 5) cr = 5;
    if (cr > 8) cr = 8;
    
    uint8_t config1 = lora_read_reg(REG_MODEM_CONFIG_1);
    config1 = (config1 & 0xF1) | ((cr - 4) << 1);
    lora_write_reg(REG_MODEM_CONFIG_1, config1);
}

bool lora_init(const lora_config_t *config) {
    memcpy(&current_config, config, sizeof(lora_config_t));
    
    // 初始化GPIO
    gpio_config_t io_conf = {
        .pin_bit_mask = (1ULL << LORA_SS_PIN) | (1ULL << LORA_RST_PIN),
        .mode = GPIO_MODE_OUTPUT,
        .pull_up_en = GPIO_PULLUP_DISABLE,
        .pull_down_en = GPIO_PULLDOWN_DISABLE,
        .intr_type = GPIO_INTR_DISABLE,
    };
    gpio_config(&io_conf);
    
    // 初始化SPI
    spi_bus_config_t buscfg = {
        .miso_io_num = 2,   // GPIO2
        .mosi_io_num = 3,   // GPIO3
        .sclk_io_num = 4,   // GPIO4
        .quadwp_io_num = -1,
        .quadhd_io_num = -1,
    };
    
    spi_device_interface_config_t devcfg = {
        .clock_speed_hz = 1000000,  // 1MHz
        .mode = 0,
        .spics_io_num = -1,  // 手动控制CS
        .queue_size = 7,
    };
    
    esp_err_t ret = spi_bus_initialize(SPI2_HOST, &buscfg, SPI_DMA_DISABLED);
    if (ret != ESP_OK) {
        ESP_LOGE(TAG, "SPI init failed");
        return false;
    }
    
    ret = spi_bus_add_device(SPI2_HOST, &devcfg, &spi_handle);
    if (ret != ESP_OK) {
        ESP_LOGE(TAG, "SPI device add failed");
        return false;
    }
    
    // 复位LoRa模块
    gpio_set_level(LORA_RST_PIN, 0);
    vTaskDelay(pdMS_TO_TICKS(10));
    gpio_set_level(LORA_RST_PIN, 1);
    vTaskDelay(pdMS_TO_TICKS(10));
    
    // 检查版本
    uint8_t version = lora_read_reg(REG_VERSION);
    if (version != 0x12) {
        ESP_LOGE(TAG, "Invalid LoRa version: 0x%02X", version);
        return false;
    }
    
    // 配置LoRa
    lora_write_reg(REG_OP_MODE, MODE_SLEEP);
    lora_write_reg(REG_OP_MODE, MODE_SLEEP | 0x80);  // LoRa模式
    
    lora_set_frequency(config->frequency);
    lora_set_signal_bandwidth(config->bandwidth);
    lora_set_spreading_factor(config->spreadingFactor);
    lora_set_coding_rate(config->codingRate);
    
    // 设置发射功率
    lora_set_tx_power(config->txPower);
    
    // 设置前导码
    lora_write_reg(REG_PREAMBLE_MSB, (config->preambleLen >> 8) & 0xFF);
    lora_write_reg(REG_PREAMBLE_LSB, config->preambleLen & 0xFF);
    
    // 设置FIFO基地址
    lora_write_reg(REG_FIFO_TX_BASE_ADDR, 0);
    lora_write_reg(REG_FIFO_RX_BASE_ADDR, 0);
    
    // 进入待机模式
    lora_write_reg(REG_OP_MODE, MODE_STDBY);
    
    ESP_LOGI(TAG, "LoRa initialized: %d Hz, SF%d, BW%d", 
             config->frequency, config->spreadingFactor, 
             config->bandwidth);
    
    return true;
}

bool lora_send(const uint8_t *data, uint8_t len) {
    // 进入待机模式
    lora_write_reg(REG_OP_MODE, MODE_STDBY);
    
    // 清除IRQ标志
    lora_write_reg(REG_IRQ_FLAGS, 0xFF);
    
    // 设置FIFO指针
    lora_write_reg(REG_FIFO_ADDR_PTR, 0);
    
    // 写入数据到FIFO
    for (int i = 0; i < len; i++) {
        lora_write_reg(REG_FIFO, data[i]);
    }
    
    // 设置负载长度
    lora_write_reg(REG_PAYLOAD_LENGTH, len);
    
    // 进入发送模式
    lora_write_reg(REG_OP_MODE, MODE_TX);
    
    // 等待发送完成
    uint32_t start = xTaskGetTickCount();
    while (!(lora_read_reg(REG_IRQ_FLAGS) & 0x08)) {  // TxDone
        if ((xTaskGetTickCount() - start) > pdMS_TO_TICKS(5000)) {
            ESP_LOGE(TAG, "TX timeout");
            return false;
        }
        vTaskDelay(pdMS_TO_TICKS(1));
    }
    
    // 清除TxDone标志
    lora_write_reg(REG_IRQ_FLAGS, 0x08);
    
    ESP_LOGD(TAG, "Packet sent: %d bytes", len);
    return true;
}

int lora_receive(uint8_t *buf, uint8_t max_len, uint32_t timeout_ms) {
    // 进入接收模式
    lora_write_reg(REG_OP_MODE, MODE_STDBY);
    lora_write_reg(REG_IRQ_FLAGS, 0xFF);
    lora_write_reg(REG_OP_MODE, MODE_RX_SINGLE);
    
    // 等待接收完成或超时
    uint32_t start = xTaskGetTickCount();
    while (!(lora_read_reg(REG_IRQ_FLAGS) & 0x40)) {  // RxDone
        if ((xTaskGetTickCount() - start) > pdMS_TO_TICKS(timeout_ms)) {
            return -1;  // 超时
        }
        vTaskDelay(pdMS_TO_TICKS(1));
    }
    
    // 检查CRC错误
    if (lora_read_reg(REG_IRQ_FLAGS) & 0x20) {
        ESP_LOGW(TAG, "CRC error");
        lora_write_reg(REG_IRQ_FLAGS, 0xFF);
        return -2;
    }
    
    // 读取RSSI和SNR
    last_rssi = lora_read_reg(REG_PKT_RSSI_VALUE) - 164;
    last_snr = ((int8_t)lora_read_reg(REG_PKT_SNR_VALUE)) * 0.25f;
    
    // 读取数据长度
    uint8_t len = lora_read_reg(REG_RX_NB_BYTES);
    if (len > max_len) len = max_len;
    
    // 设置FIFO指针
    uint8_t addr = lora_read_reg(REG_FIFO_RX_CURR_ADDR);
    lora_write_reg(REG_FIFO_ADDR_PTR, addr);
    
    // 读取数据
    for (int i = 0; i < len; i++) {
        buf[i] = lora_read_reg(REG_FIFO);
    }
    
    // 清除标志
    lora_write_reg(REG_IRQ_FLAGS, 0xFF);
    
    ESP_LOGD(TAG, "Packet received: %d bytes, RSSI: %d, SNR: %.1f", 
             len, last_rssi, last_snr);
    
    return len;
}

void lora_set_tx_power(uint8_t power) {
    if (power > 20) power = 20;
    if (power < 2) power = 2;
    
    // PA_BOOST输出
    lora_write_reg(REG_PA_CONFIG, 0x80 | (power - 2));
}

void lora_sleep(void) {
    lora_write_reg(REG_OP_MODE, MODE_SLEEP);
}

void lora_wake(void) {
    lora_write_reg(REG_OP_MODE, MODE_STDBY);
}

int16_t lora_get_rssi(void) {
    return last_rssi;
}

float lora_get_snr(void) {
    return last_snr;
}

bool lora_is_tx_done(void) {
    return (lora_read_reg(REG_IRQ_FLAGS) & 0x08) != 0;
}

bool lora_is_rx_done(void) {
    return (lora_read_reg(REG_IRQ_FLAGS) & 0x40) != 0;
}
```

### wireless_comm.h

```c
#ifndef WIRELESS_COMM_H
#define WIRELESS_COMM_H

#include <stdint.h>
#include <stdbool.h>
#include "temperature_task.h"

#define WIRELESS_MAX_RETRY      3
#define WIRELESS_TIMEOUT_MS     5000
#define WIRELESS_HEARTBEAT_MS   300000  // 5分钟

// 无线通信状态
typedef enum {
    WIRELESS_STATE_INIT = 0,
    WIRELESS_STATE_REGISTERING,
    WIRELESS_STATE_REGISTERED,
    WIRELESS_STATE_ERROR
} wireless_state_t;

// 初始化无线通信
bool wireless_comm_init(uint8_t group_id, uint8_t node_id);

// 注册到网关
bool wireless_comm_register(void);

// 发送传感器数据
bool wireless_comm_send_sensor_data(const temperature_data_t *data);

// 发送心跳
bool wireless_comm_send_heartbeat(void);

// 检查是否已注册
bool wireless_comm_is_registered(void);

// 获取当前状态
wireless_state_t wireless_comm_get_state(void);

// 获取信号质量
void wireless_comm_get_signal_quality(int16_t *rssi, float *snr);

// 设置自适应功率
void wireless_comm_set_adaptive_power(bool enable);

// 主循环任务
void wireless_comm_task(void *pvParameters);

#endif
```

### wireless_comm.c

```c
#include "wireless_comm.h"
#include "lora_driver.h"
#include "protocol.h"
#include "esp_log.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "string.h"

static const char *TAG = "WIRELESS";

static uint8_t s_group_id = 0;
static uint8_t s_node_id = 0;
static wireless_state_t s_state = WIRELESS_STATE_INIT;
static bool s_registered = false;
static uint16_t s_sequence = 0;
static bool s_adaptive_power = true;

// CRC16-CCITT计算
static uint16_t calculate_crc16(const uint8_t *data, uint16_t length) {
    uint16_t crc = 0xFFFF;
    for (uint16_t i = 0; i < length; i++) {
        crc ^= (uint16_t)data[i] << 8;
        for (int j = 0; j < 8; j++) {
            if (crc & 0x8000) {
                crc = (crc << 1) ^ 0x1021;
            } else {
                crc <<= 1;
            }
        }
    }
    return crc;
}

bool wireless_comm_init(uint8_t group_id, uint8_t node_id) {
    s_group_id = group_id;
    s_node_id = node_id;
    
    // LoRa配置
    lora_config_t config = {
        .frequency = 470000000,      // 470 MHz
        .spreadingFactor = 7,        // SF7
        .bandwidth = 125000,         // 125 kHz
        .codingRate = 5,             // 4/5
        .txPower = 17,               // 17 dBm
        .preambleLen = 8
    };
    
    if (!lora_init(&config)) {
        ESP_LOGE(TAG, "LoRa init failed");
        s_state = WIRELESS_STATE_ERROR;
        return false;
    }
    
    s_state = WIRELESS_STATE_INIT;
    ESP_LOGI(TAG, "Wireless comm initialized, group=%d, node=%d", group_id, node_id);
    
    return true;
}

bool wireless_comm_register(void) {
    if (s_state == WIRELESS_STATE_REGISTERED) {
        return true;
    }
    
    s_state = WIRELESS_STATE_REGISTERING;
    ESP_LOGI(TAG, "Registering with gateway...");
    
    // 构建注册请求
    register_request_t req;
    req.magic[0] = 0xBB;
    req.magic[1] = 0x66;
    req.type = 0x01;
    req.group_id = s_group_id;
    req.node_id = s_node_id;
    req.hw_version = 0x10;  // v1.0
    req.fw_version = 0x10;  // v1.0
    memset(req.reserved, 0, sizeof(req.reserved));
    req.crc16 = calculate_crc16((uint8_t*)&req, sizeof(req) - 2);
    
    // 发送注册请求（最多重试5次）
    for (int i = 0; i < 5; i++) {
        ESP_LOGI(TAG, "Registration attempt %d/5", i + 1);
        
        if (lora_send((uint8_t*)&req, sizeof(req))) {
            // 等待注册确认（2秒超时）
            uint8_t buf[32];
            int len = lora_receive(buf, sizeof(buf), 2000);
            
            if (len > 0) {
                // 检查是否是注册确认
                if (buf[0] == 0xBB && buf[1] == 0x66 && buf[2] == 0x81) {
                    ESP_LOGI(TAG, "Registration confirmed");
                    s_registered = true;
                    s_state = WIRELESS_STATE_REGISTERED;
                    return true;
                }
            }
        }
        
        vTaskDelay(pdMS_TO_TICKS(1000));
    }
    
    ESP_LOGW(TAG, "Registration failed");
    s_state = WIRELESS_STATE_ERROR;
    return false;
}

bool wireless_comm_send_sensor_data(const temperature_data_t *data) {
    if (!s_registered) {
        ESP_LOGW(TAG, "Not registered, cannot send");
        return false;
    }
    
    // 构建数据包
    sensor_data_packet_t pkt;
    pkt.magic[0] = 0xAA;
    pkt.magic[1] = 0x55;
    pkt.version = 0x01;
    pkt.group_id = s_group_id;
    pkt.node_id = s_node_id;
    
    for (int i = 0; i < 4; i++) {
        pkt.temperatures[i] = data->temperatures[i];
    }
    
    pkt.battery = data->battery_percent;
    
    // 设置状态位
    pkt.status = 0;
    if (data->battery_percent < 20) {
        pkt.status |= STATUS_LOW_BAT;
    }
    for (int i = 0; i < 4; i++) {
        if (!data->valid[i]) {
            pkt.status |= STATUS_SENSOR_ERR;
            break;
        }
    }
    
    pkt.seq = s_sequence++;
    pkt.timestamp = data->timestamp;
    pkt.crc16 = calculate_crc16((uint8_t*)&pkt, sizeof(pkt) - 2);
    
    // 自适应功率调整
    if (s_adaptive_power) {
        int16_t rssi = lora_get_rssi();
        if (rssi < -100) {
            lora_set_tx_power(20);  // 信号弱，最大功率
        } else if (rssi < -80) {
            lora_set_tx_power(17);  // 中等功率
        } else {
            lora_set_tx_power(14);  // 信号好，省电
        }
    }
    
    // 发送并重试
    for (int retry = 0; retry < WIRELESS_MAX_RETRY; retry++) {
        if (lora_send((uint8_t*)&pkt, sizeof(pkt))) {
            ESP_LOGD(TAG, "Data sent, seq=%d", pkt.seq);
            
            // 可选：等待ACK
            uint8_t buf[8];
            int len = lora_receive(buf, sizeof(buf), 500);
            if (len > 0 && buf[0] == 0xAA && buf[1] == 0x55 && buf[2] == 0x80) {
                ESP_LOGD(TAG, "ACK received");
            }
            
            return true;
        }
        
        ESP_LOGW(TAG, "Send failed, retry %d/%d", retry + 1, WIRELESS_MAX_RETRY);
        vTaskDelay(pdMS_TO_TICKS(100));
    }
    
    ESP_LOGW(TAG, "Send failed after %d retries", WIRELESS_MAX_RETRY);
    return false;
}

bool wireless_comm_send_heartbeat(void) {
    if (!s_registered) return false;
    
    heartbeat_packet_t pkt;
    pkt.magic[0] = 0xCC;
    pkt.magic[1] = 0x77;
    pkt.type = 0x02;
    pkt.group_id = s_group_id;
    pkt.node_id = s_node_id;
    pkt.status = 0;
    pkt.crc16 = calculate_crc16((uint8_t*)&pkt, sizeof(pkt) - 2);
    
    return lora_send((uint8_t*)&pkt, sizeof(pkt));
}

bool wireless_comm_is_registered(void) {
    return s_registered;
}

wireless_state_t wireless_comm_get_state(void) {
    return s_state;
}

void wireless_comm_get_signal_quality(int16_t *rssi, float *snr) {
    *rssi = lora_get_rssi();
    *snr = lora_get_snr();
}

void wireless_comm_set_adaptive_power(bool enable) {
    s_adaptive_power = enable;
}

void wireless_comm_task(void *pvParameters) {
    // 注册到网关
    while (!wireless_comm_register()) {
        ESP_LOGW(TAG, "Registration failed, retrying in 10s...");
        vTaskDelay(pdMS_TO_TICKS(10000));
    }
    
    uint32_t last_heartbeat = 0;
    
    while (1) {
        // 获取温度数据
        temperature_data_t data = temperature_task_get_data();
        
        if (temperature_task_data_valid()) {
            // 发送传感器数据
            if (!wireless_comm_send_sensor_data(&data)) {
                ESP_LOGW(TAG, "Failed to send sensor data");
            }
        }
        
        // 定期发送心跳
        uint32_t now = xTaskGetTickCount();
        if ((now - last_heartbeat) > pdMS_TO_TICKS(WIRELESS_HEARTBEAT_MS)) {
            wireless_comm_send_heartbeat();
            last_heartbeat = now;
        }
        
        // 进入睡眠前关闭LoRa
        lora_sleep();
        
        // 等待下一个采集周期
        vTaskDelay(pdMS_TO_TICKS(temperature_task_get_interval()));
        
        // 唤醒LoRa
        lora_wake();
    }
}
```

### 集成到主程序

修改 `main.c`：

```c
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_log.h"
#include "temperature_task.h"
#include "wireless_comm.h"
#include "nvs_flash.h"

static const char *TAG = "MAIN";

// 从NVS读取或默认配置
#define DEFAULT_GROUP_ID  1
#define DEFAULT_NODE_ID   1

void app_main(void) {
    ESP_LOGI(TAG, "=================================");
    ESP_LOGI(TAG, "Sensor Node Firmware Starting...");
    ESP_LOGI(TAG, "MCU: ESP32-C3, LoRa: RFM95W");
    ESP_LOGI(TAG, "=================================");
    
    // 初始化NVS
    esp_err_t ret = nvs_flash_init();
    if (ret == ESP_ERR_NVS_NO_FREE_PAGES || ret == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        ESP_ERROR_CHECK(nvs_flash_erase());
        ret = nvs_flash_init();
    }
    ESP_ERROR_CHECK(ret);
    
    // 初始化温度采集任务
    temperature_task_init();
    
    // 初始化无线通信
    uint8_t group_id = DEFAULT_GROUP_ID;
    uint8_t node_id = DEFAULT_NODE_ID;
    
    if (!wireless_comm_init(group_id, node_id)) {
        ESP_LOGE(TAG, "Wireless init failed");
        return;
    }
    
    // 创建无线通信任务
    xTaskCreate(wireless_comm_task, "wireless_task", 4096, NULL, 4, NULL);
    
    ESP_LOGI(TAG, "System initialized successfully");
    
    // 主循环
    while (1) {
        vTaskDelay(pdMS_TO_TICKS(10000));
        
        // 打印状态
        int16_t rssi;
        float snr;
        wireless_comm_get_signal_quality(&rssi, &snr);
        
        ESP_LOGI(TAG, "Status: RSSI=%d dBm, SNR=%.1f dB", rssi, snr);
    }
}
```

---

## 测试计划

### 测试1：通信距离测试

**测试环境**：
- 空旷室外环境
- 距离：10m、100m、500m、1000m
- 障碍物：墙壁、树木

**测试程序**：
```c
void test_distance(void) {
    wireless_comm_init(1, 1);
    wireless_comm_register();
    
    temperature_data_t data = {
        .temperatures = {2500, 2520, 2480, 2510},
        .battery_percent = 85,
        .valid = {true, true, true, true}
    };
    
    int success = 0;
    for (int i = 0; i < 100; i++) {
        if (wireless_comm_send_sensor_data(&data)) {
            success++;
        }
        vTaskDelay(pdMS_TO_TICKS(1000));
    }
    
    int16_t rssi;
    float snr;
    wireless_comm_get_signal_quality(&rssi, &snr);
    
    ESP_LOGI(TAG, "Success rate: %d%%, RSSI: %d, SNR: %.1f", 
             success, rssi, snr);
}
```

**验收标准**：
- 500米空旷环境：成功率>95%
- 有1堵墙：成功率>90%
- RSSI > -100dBm

### 测试2：丢包率测试

**测试方法**：
- 连续发送1000包
- 主控制器统计接收数量

**验收标准**：
- 丢包率<5%

### 测试3：功耗测试

**测试方法**：
- 测量LoRa发送时电流
- 测量LoRa睡眠时电流

**验收标准**：
- 发送峰值<120mA（20dBm）
- 睡眠电流<2μA

### 测试4：自适应功率测试

**测试方法**：
- 改变距离观察功率调整
- 验证省电效果

---

## 任务拆分

| 子任务 | 工时 | 负责人 |
|--------|------|--------|
| LoRa驱动开发（SX1276） | 12h | |
| 数据包协议实现 | 6h | |
| 注册与心跳机制 | 6h | |
| 自适应功率 | 4h | |
| 集成与测试 | 6h | |

---

## 依赖关系

**前置依赖**：
- Story 1.3: 硬件组装与调试
- Story 2.1: 传感器节点固件 - 温度采集

**后续依赖**：
- Story 2.3: 主控制器固件 - 数据接收
- Story 5.1: 系统集成

---

## Dev Notes

### LoRa参数调优指南

**扩频因子（SF）选择**：

| SF | 数据率 | 灵敏度 | 距离 | 适用场景 |
|----|--------|--------|------|----------|
| 7  | 高     | -123dBm | 近   | 近距离、高速 |
| 9  | 中     | -129dBm | 中   | 平衡模式 |
| 12 | 低     | -137dBm | 远   | 远距离、低速 |

**推荐配置**：
- 默认：SF7, BW125kHz, CR4/5（平衡）
- 远距离：SF12, BW125kHz, CR4/8（最远距离）
- 省电：SF7, BW125kHz, CR4/5, TX=14dBm

### 470MHz频段法规

- 中国470-510MHz为免执照ISM频段
- 发射功率限制：≤50mW (17dBm) 一般使用
- 本设计使用20dBm（100mW），需确认当地法规

### 数据包大小优化

当前数据包32字节，LoRa传输时间：
- SF7: ~100ms
- SF12: ~1500ms

建议保持数据包<64字节以获得最佳性能。

---

## 参考资料

- [architecture.md](../../planning-artifacts/architecture.md) - 系统架构设计
- [SX1276 Datasheet](https://www.semtech.com/products/wireless-rf/lora-transceivers/sx1276)
- [RFM95W Module Spec](https://www.hoperf.com/modules/lora/RFM95W.html)
- [LoRaWAN Regional Parameters](https://lora-alliance.org/resource_hub/rp2-1-0-3-lorawan-regional-parameters/)

---

## 变更记录

| 版本 | 日期 | 变更内容 | 作者 |
|------|------|----------|------|
| v1.0.0 | 2026-02-25 | 初始版本（ESP-NOW） | JZ |
| v2.0.0 | 2026-02-27 | 更新为LoRa方案（RFM95W 470MHz） | JZ |
