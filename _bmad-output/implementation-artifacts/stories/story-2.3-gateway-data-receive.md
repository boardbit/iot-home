# Story 2.3: 主控制器固件 - 数据接收与存储

---

## 基本信息

| 属性 | 值 |
|------|-----|
| Story ID | 2.3 |
| 所属Epic | Epic 2: 嵌入式固件开发 |
| 优先级 | P0 |
| 预估工时 | 32小时 |
| 状态 | 待开始 |

---

## 用户故事

**作为** 嵌入式开发工程师  
**我希望** 开发主控制器的LoRa数据接收和本地存储功能  
**以便** 聚合多路传感器数据并持久化到SD卡

---

## 验收标准

- [ ] 实现LoRa（RFM95W/SX1276）接收驱动
- [ ] 实现多节点数据接收（最多16个节点）
- [ ] 实现数据解析和CRC校验
- [ ] 实现本地SD卡数据存储（CSV格式）
- [ ] 实现节点在线状态检测
- [ ] 实现数据缓存（断网时本地存储）
- [ ] 支持发送ACK确认
- [ ] 实现数据转发到控制逻辑模块

---

## 技术方案

### 系统架构

```
┌─────────────────────────────────────────────────────────────┐
│                     主控制器数据接收模块                        │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ LoRa接收驱动  │─►│ 数据解析校验 │─►│ 内存缓冲区   │      │
│  │ (RFM95W)    │  │ (CRC/格式)   │  │ (环形队列)   │      │
│  └──────────────┘  └──────────────┘  └──────┬───────┘      │
│                                             │               │
│                             ┌───────────────┼───────────┐   │
│                             ▼               ▼           ▼   │
│                       ┌──────────┐  ┌──────────┐  ┌──────┐  │
│                       │ SD卡存储 │  │ 控制逻辑 │  │ 云端 │  │
│                       │ (CSV)   │  │  转发   │  │ 同步 │  │
│                       └──────────┘  └──────────┘  └──────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 数据流

```
传感器节点1 ──┐
传感器节点2 ──┼──► LoRa接收 ──► 数据解析 ──► 内存队列 ──► SD卡/控制逻辑
传感器节点3 ──┤
传感器节点4 ──┘
```

### LoRa接收配置

```cpp
// 主控制器LoRa配置（与传感器节点匹配）
#define LORA_FREQUENCY      470E6   // 470 MHz
#define LORA_BANDWIDTH      125E3   // 125 kHz
#define LORA_SPREADING_F    7       // SF7
#define LORA_CODING_RATE    5       // 4/5
#define LORA_TX_POWER       20      // 20 dBm (网关功率更大)
```

---

## 代码实现

### 文件结构

```
gateway-firmware/
├── include/
│   ├── lora_driver.h
│   ├── data_receiver.h
│   ├── data_storage.h
│   └── node_manager.h
├── src/
│   ├── lora_driver.c
│   ├── data_receiver.c
│   ├── data_storage.c
│   ├── node_manager.c
│   └── main.c
└── platformio.ini
```

### data_receiver.h

```c
#ifndef DATA_RECEIVER_H
#define DATA_RECEIVER_H

#include <stdint.h>
#include <stdbool.h>

#define MAX_SENSOR_NODES    16   // 最多支持16个节点(4组×4路)
#define NODE_TIMEOUT_MS     120000  // 2分钟超时判定离线
#define MAX_DATA_QUEUE      64   // 数据队列大小

// 传感器节点数据结构
typedef struct {
    uint8_t group_id;
    uint8_t node_id;
    int16_t temperatures[4];  // ×100
    bool temp_valid[4];
    uint8_t battery;
    uint8_t status;
    uint32_t timestamp;
    uint32_t recv_time;       // 接收时间戳
    int16_t rssi;             // 信号强度
    float snr;                // 信噪比
} sensor_node_data_t;

// 节点状态
typedef struct {
    uint8_t group_id;
    uint8_t node_id;
    bool online;
    uint32_t last_seen;       // 最后通信时间
    uint32_t packet_count;    // 接收包计数
    uint32_t error_count;     // 错误计数
    int16_t last_rssi;        // 最近信号强度
} node_status_t;

// 初始化数据接收器
bool data_receiver_init(void);

// 启动接收任务
void data_receiver_start(void);

// 获取指定节点数据
bool data_receiver_get_node_data(uint8_t group_id, uint8_t node_id, 
                                  sensor_node_data_t *data);

// 获取所有节点数据
int data_receiver_get_all_data(sensor_node_data_t *data, int max_count);

// 检查节点是否在线
bool data_receiver_is_node_online(uint8_t group_id, uint8_t node_id);

// 获取节点状态
bool data_receiver_get_node_status(uint8_t group_id, uint8_t node_id, 
                                    node_status_t *status);

// 获取所有在线节点数量
int data_receiver_get_online_count(void);

// 注册数据回调（供控制逻辑使用）
typedef void (*data_received_cb_t)(const sensor_node_data_t *data);
void data_receiver_register_callback(data_received_cb_t callback);

#endif
```

### data_receiver.c

```c
#include "data_receiver.h"
#include "lora_driver.h"
#include "data_storage.h"
#include "esp_log.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "freertos/queue.h"
#include "string.h"

static const char *TAG = "DATA_RECV";

// 数据包格式（与传感器节点一致）
typedef struct __attribute__((packed)) {
    uint8_t  magic[2];
    uint8_t  version;
    uint8_t  group_id;
    uint8_t  node_id;
    int16_t  temperatures[4];
    uint8_t  battery;
    uint8_t  status;
    uint16_t seq;
    uint32_t timestamp;
    uint16_t crc16;
} sensor_data_packet_t;

// 注册请求包
typedef struct __attribute__((packed)) {
    uint8_t  magic[2];
    uint8_t  type;
    uint8_t  group_id;
    uint8_t  node_id;
    uint8_t  hw_version;
    uint8_t  fw_version;
    uint8_t  reserved[6];
    uint16_t crc16;
} register_request_t;

// 心跳包
typedef struct __attribute__((packed)) {
    uint8_t  magic[2];
    uint8_t  type;
    uint8_t  group_id;
    uint8_t  node_id;
    uint8_t  status;
    uint16_t crc16;
} heartbeat_packet_t;

static sensor_node_data_t s_node_data[MAX_SENSOR_NODES];
static node_status_t s_node_status[MAX_SENSOR_NODES];
static QueueHandle_t s_data_queue;
static data_received_cb_t s_data_callback = NULL;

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

// 节点索引计算
static int get_node_index(uint8_t group_id, uint8_t node_id) {
    if (group_id < 1 || group_id > 4 || node_id < 1 || node_id > 4) {
        return -1;
    }
    return (group_id - 1) * 4 + (node_id - 1);
}

// 发送ACK
static void send_ack(uint8_t group_id, uint8_t node_id, uint8_t type) {
    uint8_t ack[5] = {0xAA, 0x55, type, group_id, node_id};
    lora_send(ack, sizeof(ack));
}

// 发送注册确认
static void send_register_ack(uint8_t group_id, uint8_t node_id) {
    uint8_t ack[16];
    ack[0] = 0xBB;
    ack[1] = 0x66;
    ack[2] = 0x81;  // 注册确认类型
    ack[3] = group_id;
    ack[4] = node_id;
    memset(&ack[5], 0, 9);
    
    uint16_t crc = calculate_crc16(ack, 14);
    ack[14] = (crc >> 8) & 0xFF;
    ack[15] = crc & 0xFF;
    
    lora_send(ack, sizeof(ack));
    ESP_LOGI(TAG, "Register ACK sent to G%d-N%d", group_id, node_id);
}

// 处理接收到的数据包
static void process_packet(const uint8_t *data, int len, int16_t rssi, float snr) {
    if (len < 3) return;
    
    uint32_t now = xTaskGetTickCount();
    
    // 检查帧头类型
    if (data[0] == 0xBB && data[1] == 0x66) {
        // 注册请求
        if (len == sizeof(register_request_t) && data[2] == 0x01) {
            register_request_t *req = (register_request_t *)data;
            
            // 验证CRC
            uint16_t crc = calculate_crc16(data, len - 2);
            uint16_t pkt_crc = (data[len-2] << 8) | data[len-1];
            if (crc != pkt_crc) {
                ESP_LOGW(TAG, "Register CRC mismatch");
                return;
            }
            
            ESP_LOGI(TAG, "Register request from G%d-N%d", 
                     req->group_id, req->node_id);
            
            // 发送注册确认
            send_register_ack(req->group_id, req->node_id);
            
            // 更新节点状态
            int idx = get_node_index(req->group_id, req->node_id);
            if (idx >= 0) {
                s_node_status[idx].group_id = req->group_id;
                s_node_status[idx].node_id = req->node_id;
                s_node_status[idx].online = true;
                s_node_status[idx].last_seen = now;
            }
        }
        return;
    }
    
    if (data[0] == 0xCC && data[1] == 0x77) {
        // 心跳包
        if (len == sizeof(heartbeat_packet_t) && data[2] == 0x02) {
            heartbeat_packet_t *hb = (heartbeat_packet_t *)data;
            
            int idx = get_node_index(hb->group_id, hb->node_id);
            if (idx >= 0) {
                s_node_status[idx].last_seen = now;
                s_node_status[idx].online = true;
                ESP_LOGD(TAG, "Heartbeat from G%d-N%d", hb->group_id, hb->node_id);
            }
        }
        return;
    }
    
    if (data[0] == 0xAA && data[1] == 0x55) {
        // 传感器数据包
        if (len != sizeof(sensor_data_packet_t)) {
            ESP_LOGW(TAG, "Invalid packet size: %d", len);
            return;
        }
        
        sensor_data_packet_t *pkt = (sensor_data_packet_t *)data;
        
        // 验证CRC
        uint16_t crc = calculate_crc16(data, len - 2);
        if (crc != pkt->crc16) {
            ESP_LOGW(TAG, "CRC mismatch from G%d-N%d", pkt->group_id, pkt->node_id);
            return;
        }
        
        int idx = get_node_index(pkt->group_id, pkt->node_id);
        if (idx < 0) {
            ESP_LOGW(TAG, "Invalid node ID: G%d-N%d", pkt->group_id, pkt->node_id);
            return;
        }
        
        // 存储数据
        s_node_data[idx].group_id = pkt->group_id;
        s_node_data[idx].node_id = pkt->node_id;
        for (int i = 0; i < 4; i++) {
            s_node_data[idx].temperatures[i] = pkt->temperatures[i];
            s_node_data[idx].temp_valid[i] = (pkt->status & 0x02) == 0;
        }
        s_node_data[idx].battery = pkt->battery;
        s_node_data[idx].status = pkt->status;
        s_node_data[idx].timestamp = pkt->timestamp;
        s_node_data[idx].recv_time = now;
        s_node_data[idx].rssi = rssi;
        s_node_data[idx].snr = snr;
        
        // 更新节点状态
        s_node_status[idx].group_id = pkt->group_id;
        s_node_status[idx].node_id = pkt->node_id;
        s_node_status[idx].online = true;
        s_node_status[idx].last_seen = now;
        s_node_status[idx].packet_count++;
        s_node_status[idx].last_rssi = rssi;
        
        ESP_LOGI(TAG, "Data from G%d-N%d: T=%d,%d,%d,%d BAT=%d%% RSSI=%d", 
                 pkt->group_id, pkt->node_id,
                 pkt->temperatures[0], pkt->temperatures[1],
                 pkt->temperatures[2], pkt->temperatures[3],
                 pkt->battery, rssi);
        
        // 发送到队列
        xQueueSend(s_data_queue, &s_node_data[idx], 0);
        
        // 回调通知
        if (s_data_callback) {
            s_data_callback(&s_node_data[idx]);
        }
        
        // 发送ACK
        send_ack(pkt->group_id, pkt->node_id, 0x80);
        
        return;
    }
    
    ESP_LOGW(TAG, "Unknown packet type: 0x%02X 0x%02X", data[0], data[1]);
}

// 接收任务
static void receiver_task(void *pvParameters) {
    uint8_t buf[64];
    
    ESP_LOGI(TAG, "Receiver task started");
    
    while (1) {
        // 接收数据（非阻塞，1秒超时）
        int len = lora_receive(buf, sizeof(buf), 1000);
        
        if (len > 0) {
            int16_t rssi = lora_get_rssi();
            float snr = lora_get_snr();
            process_packet(buf, len, rssi, snr);
        }
        
        // 检查节点超时
        uint32_t now = xTaskGetTickCount();
        for (int i = 0; i < MAX_SENSOR_NODES; i++) {
            if (s_node_status[i].online) {
                if ((now - s_node_status[i].last_seen) > pdMS_TO_TICKS(NODE_TIMEOUT_MS)) {
                    s_node_status[i].online = false;
                    ESP_LOGW(TAG, "Node G%d-N%d offline (timeout)", 
                             s_node_status[i].group_id, 
                             s_node_status[i].node_id);
                }
            }
        }
    }
}

bool data_receiver_init(void) {
    memset(s_node_data, 0, sizeof(s_node_data));
    memset(s_node_status, 0, sizeof(s_node_status));
    
    // 创建数据队列
    s_data_queue = xQueueCreate(MAX_DATA_QUEUE, sizeof(sensor_node_data_t));
    if (!s_data_queue) {
        ESP_LOGE(TAG, "Failed to create data queue");
        return false;
    }
    
    // 初始化LoRa
    lora_config_t config = {
        .frequency = 470000000,
        .spreadingFactor = 7,
        .bandwidth = 125000,
        .codingRate = 5,
        .txPower = 20,  // 网关使用最大功率
        .preambleLen = 8
    };
    
    if (!lora_init(&config)) {
        ESP_LOGE(TAG, "LoRa init failed");
        return false;
    }
    
    ESP_LOGI(TAG, "Data receiver initialized");
    return true;
}

void data_receiver_start(void) {
    xTaskCreate(receiver_task, "receiver_task", 4096, NULL, 5, NULL);
}

bool data_receiver_get_node_data(uint8_t group_id, uint8_t node_id, 
                                  sensor_node_data_t *data) {
    int idx = get_node_index(group_id, node_id);
    if (idx < 0 || idx >= MAX_SENSOR_NODES) return false;
    
    // 检查数据是否有效（60秒内）
    if (xTaskGetTickCount() - s_node_data[idx].recv_time > pdMS_TO_TICKS(60000)) {
        return false;
    }
    
    *data = s_node_data[idx];
    return true;
}

int data_receiver_get_all_data(sensor_node_data_t *data, int max_count) {
    int count = 0;
    uint32_t now = xTaskGetTickCount();
    
    for (int i = 0; i < MAX_SENSOR_NODES && count < max_count; i++) {
        // 只返回在线节点（60秒内收到数据）
        if (now - s_node_data[i].recv_time < pdMS_TO_TICKS(60000)) {
            data[count++] = s_node_data[i];
        }
    }
    
    return count;
}

bool data_receiver_is_node_online(uint8_t group_id, uint8_t node_id) {
    int idx = get_node_index(group_id, node_id);
    if (idx < 0 || idx >= MAX_SENSOR_NODES) return false;
    
    return s_node_status[idx].online;
}

bool data_receiver_get_node_status(uint8_t group_id, uint8_t node_id, 
                                    node_status_t *status) {
    int idx = get_node_index(group_id, node_id);
    if (idx < 0 || idx >= MAX_SENSOR_NODES) return false;
    
    *status = s_node_status[idx];
    return true;
}

int data_receiver_get_online_count(void) {
    int count = 0;
    for (int i = 0; i < MAX_SENSOR_NODES; i++) {
        if (s_node_status[i].online) count++;
    }
    return count;
}

void data_receiver_register_callback(data_received_cb_t callback) {
    s_data_callback = callback;
}
```

### data_storage.h

```c
#ifndef DATA_STORAGE_H
#define DATA_STORAGE_H

#include <stdint.h>
#include <stdbool.h>
#include "data_receiver.h"

// 初始化存储模块
bool data_storage_init(void);

// 保存传感器数据
bool data_storage_save_sensor_data(const sensor_node_data_t *data);

// 获取存储状态
void data_storage_get_status(uint32_t *total_records, uint32_t *free_space_kb);

// 导出数据到文件（用于批量上传）
bool data_storage_export_for_upload(const char *filename, 
                                     uint32_t start_time, 
                                     uint32_t end_time);

// 存储任务（后台写入SD卡）
void data_storage_task(void *pvParameters);

#endif
```

### data_storage.c

```c
#include "data_storage.h"
#include "esp_vfs_fat.h"
#include "sdmmc_cmd.h"
#include "esp_log.h"
#include "string.h"
#include <stdio.h>
#include <time.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "freertos/queue.h"

static const char *TAG = "DATA_STORAGE";

#define MOUNT_POINT "/sdcard"
#define DATA_FILE "/sdcard/sensor_data.csv"
#define MAX_FILE_SIZE (10 * 1024 * 1024)  // 10MB
#define STORAGE_QUEUE_SIZE 32

static sdmmc_card_t *s_card = NULL;
static bool s_storage_ready = false;
static QueueHandle_t s_storage_queue;

// 获取当前时间字符串
static void get_timestamp_str(char *buf, size_t buf_size) {
    time_t now = time(NULL);
    struct tm *tm_info = localtime(&now);
    strftime(buf, buf_size, "%Y-%m-%d %H:%M:%S", tm_info);
}

bool data_storage_init(void) {
    esp_vfs_fat_sdmmc_mount_config_t mount_config = {
        .format_if_mount_failed = false,
        .max_files = 5,
        .allocation_unit_size = 16 * 1024
    };
    
    sdmmc_host_t host = SDMMC_HOST_DEFAULT();
    sdmmc_slot_config_t slot_config = SDMMC_SLOT_CONFIG_DEFAULT();
    
    // GPIO配置 (ESP32-S3)
    slot_config.width = 1;  // 1线模式
    slot_config.clk = GPIO_NUM_15;
    slot_config.cmd = GPIO_NUM_14;
    slot_config.d0 = GPIO_NUM_16;
    
    // 挂载SD卡
    esp_err_t ret = esp_vfs_fat_sdmmc_mount(MOUNT_POINT, &host, 
                                            &slot_config, &mount_config, &s_card);
    if (ret != ESP_OK) {
        ESP_LOGE(TAG, "Failed to mount SD card: %s", esp_err_to_name(ret));
        return false;
    }
    
    ESP_LOGI(TAG, "SD card mounted, size: %lluMB", 
             ((uint64_t)s_card->csd.capacity) * s_card->csd.sector_size / (1024 * 1024));
    
    // 检查并创建数据文件
    FILE *f = fopen(DATA_FILE, "a");
    if (f == NULL) {
        ESP_LOGE(TAG, "Failed to open data file");
        return false;
    }
    
    // 如果是新文件，写入CSV头
    fseek(f, 0, SEEK_END);
    if (ftell(f) == 0) {
        fprintf(f, "timestamp,group_id,node_id,temp1,temp2,temp3,temp4,battery,status,rssi,snr\n");
    }
    fclose(f);
    
    // 创建存储队列
    s_storage_queue = xQueueCreate(STORAGE_QUEUE_SIZE, sizeof(sensor_node_data_t));
    if (!s_storage_queue) {
        ESP_LOGE(TAG, "Failed to create storage queue");
        return false;
    }
    
    s_storage_ready = true;
    ESP_LOGI(TAG, "Data storage initialized");
    return true;
}

bool data_storage_save_sensor_data(const sensor_node_data_t *data) {
    if (!s_storage_ready) return false;
    
    // 发送到队列，由后台任务写入
    if (xQueueSend(s_storage_queue, data, 0) != pdTRUE) {
        ESP_LOGW(TAG, "Storage queue full, dropping data");
        return false;
    }
    
    return true;
}

void data_storage_task(void *pvParameters) {
    sensor_node_data_t data;
    char timestamp[32];
    
    ESP_LOGI(TAG, "Storage task started");
    
    while (1) {
        // 等待数据
        if (xQueueReceive(s_storage_queue, &data, pdMS_TO_TICKS(1000)) == pdTRUE) {
            FILE *f = fopen(DATA_FILE, "a");
            if (f == NULL) {
                ESP_LOGE(TAG, "Failed to open data file for writing");
                continue;
            }
            
            get_timestamp_str(timestamp, sizeof(timestamp));
            
            fprintf(f, "%s,%d,%d,%d,%d,%d,%d,%d,%d,%d,%.1f\n",
                    timestamp,
                    data.group_id,
                    data.node_id,
                    data.temperatures[0],
                    data.temperatures[1],
                    data.temperatures[2],
                    data.temperatures[3],
                    data.battery,
                    data.status,
                    data.rssi,
                    data.snr);
            
            fclose(f);
            
            // 检查文件大小，超过限制则轮转
            struct stat st;
            if (stat(DATA_FILE, &st) == 0 && st.st_size > MAX_FILE_SIZE) {
                char old_file[64];
                snprintf(old_file, sizeof(old_file), 
                         "/sdcard/sensor_data_%s.csv", timestamp);
                rename(DATA_FILE, old_file);
                
                FILE *nf = fopen(DATA_FILE, "w");
                if (nf) {
                    fprintf(nf, "timestamp,group_id,node_id,temp1,temp2,temp3,temp4,battery,status,rssi,snr\n");
                    fclose(nf);
                }
                
                ESP_LOGI(TAG, "Data file rotated");
            }
        }
    }
}

void data_storage_get_status(uint32_t *total_records, uint32_t *free_space_kb) {
    if (!s_storage_ready) {
        *total_records = 0;
        *free_space_kb = 0;
        return;
    }
    
    // 统计记录数
    FILE *f = fopen(DATA_FILE, "r");
    if (f) {
        int count = -1;  // 减去标题行
        char buf[256];
        while (fgets(buf, sizeof(buf), f)) {
            count++;
        }
        fclose(f);
        *total_records = count > 0 ? count : 0;
    } else {
        *total_records = 0;
    }
    
    // 获取剩余空间
    FATFS *fs;
    DWORD fre_clust, fre_sect, tot_sect;
    if (f_getfree("0:", &fre_clust, &fs) == FR_OK) {
        tot_sect = (fs->n_fatent - 2) * fs->csize;
        fre_sect = fre_clust * fs->csize;
        *free_space_kb = fre_sect / 2;  // 512 bytes per sector
    } else {
        *free_space_kb = 0;
    }
}

bool data_storage_export_for_upload(const char *filename, 
                                     uint32_t start_time, 
                                     uint32_t end_time) {
    // 导出指定时间范围的数据到上传文件
    // 用于断网恢复后的批量上传
    // TODO: 实现此功能
    return true;
}
```

### 集成到主程序

```c
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_log.h"
#include "data_receiver.h"
#include "data_storage.h"
#include "nvs_flash.h"

static const char *TAG = "GATEWAY";

void app_main(void) {
    ESP_LOGI(TAG, "=================================");
    ESP_LOGI(TAG, "Gateway Firmware Starting...");
    ESP_LOGI(TAG, "MCU: ESP32-S3, LoRa: RFM95W");
    ESP_LOGI(TAG, "=================================");
    
    // 初始化NVS
    esp_err_t ret = nvs_flash_init();
    if (ret == ESP_ERR_NVS_NO_FREE_PAGES || ret == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        ESP_ERROR_CHECK(nvs_flash_erase());
        ret = nvs_flash_init();
    }
    ESP_ERROR_CHECK(ret);
    
    // 初始化数据接收
    if (!data_receiver_init()) {
        ESP_LOGE(TAG, "Data receiver init failed");
        return;
    }
    
    // 初始化数据存储
    if (!data_storage_init()) {
        ESP_LOGW(TAG, "Data storage init failed, continuing without SD card");
    } else {
        // 启动存储任务
        xTaskCreate(data_storage_task, "storage_task", 4096, NULL, 3, NULL);
    }
    
    // 启动接收任务
    data_receiver_start();
    
    ESP_LOGI(TAG, "Gateway initialized successfully");
    
    // 主循环 - 打印状态
    while (1) {
        vTaskDelay(pdMS_TO_TICKS(10000));
        
        int online_count = data_receiver_get_online_count();
        ESP_LOGI(TAG, "Online nodes: %d/16", online_count);
        
        // 打印各节点状态
        for (int g = 1; g <= 4; g++) {
            for (int n = 1; n <= 4; n++) {
                sensor_node_data_t data;
                if (data_receiver_get_node_data(g, n, &data)) {
                    ESP_LOGI(TAG, "  G%d-N%d: T=%d.%02d,%d.%02d,%d.%02d,%d.%02d BAT=%d%% RSSI=%d",
                             g, n,
                             data.temperatures[0]/100, abs(data.temperatures[0])%100,
                             data.temperatures[1]/100, abs(data.temperatures[1])%100,
                             data.temperatures[2]/100, abs(data.temperatures[2])%100,
                             data.temperatures[3]/100, abs(data.temperatures[3])%100,
                             data.battery, data.rssi);
                }
            }
        }
        
        // 打印存储状态
        uint32_t records, free_kb;
        data_storage_get_status(&records, &free_kb);
        ESP_LOGI(TAG, "Storage: %lu records, %lu KB free", records, free_kb);
    }
}
```

---

## 测试计划

### 测试1：多节点接收测试

**测试方法**：
- 同时开启4个传感器节点
- 每个节点发送100包
- 统计接收成功率

**验收标准**：
- 每个节点接收成功率>95%
- 无数据混淆

### 测试2：SD卡存储测试

**测试方法**：
- 连续运行24小时
- 检查数据完整性
- 验证文件轮转

**验收标准**：
- 数据无丢失
- CSV格式正确
- 文件轮转正常

### 测试3：节点离线检测

**测试方法**：
- 关闭某个传感器节点
- 观察离线判定时间

**验收标准**：
- 2分钟内判定离线

---

## 任务拆分

| 子任务 | 工时 | 负责人 |
|--------|------|--------|
| LoRa接收驱动开发 | 8h | |
| 数据解析与缓存 | 6h | |
| SD卡存储开发 | 8h | |
| 节点管理 | 4h | |
| 集成测试 | 6h | |

---

## 依赖关系

**前置依赖**：
- Story 1.3: 硬件组装与调试
- Story 2.2: 传感器节点固件 - LoRa无线通信

**后续依赖**：
- Story 2.4: 主控制器固件 - 控制逻辑
- Story 2.5: 主控制器固件 - 网络通信

---

## Dev Notes

### LoRa接收优化

1. **连续接收模式**：网关使用连续接收模式（RX_CONTINUOUS）
2. **双天线分集**：可选配双天线提高接收可靠性
3. **频率跳变**：多网关场景可使用不同频率避免冲突

### 数据存储策略

1. **环形缓冲区**：内存中使用环形缓冲区缓存数据
2. **批量写入**：SD卡批量写入减少磨损
3. **文件轮转**：单文件10MB限制，自动创建新文件

### 节点管理策略

1. **超时判定**：2分钟无数据判定离线
2. **心跳检测**：可选心跳包快速检测
3. **信号质量记录**：记录RSSI/SNR用于网络优化

---

## 参考资料

- [architecture.md](../../planning-artifacts/architecture.md) - 系统架构设计
- [SX1276 Datasheet](https://www.semtech.com/products/wireless-rf/lora-transceivers/sx1276)
- [ESP32 SD Card Example](https://github.com/espressif/esp-idf/tree/master/examples/storage/sd_card)

---

## 变更记录

| 版本 | 日期 | 变更内容 | 作者 |
|------|------|----------|------|
| v1.0.0 | 2026-02-25 | 初始版本（ESP-NOW） | JZ |
| v2.0.0 | 2026-02-27 | 更新为LoRa方案（RFM95W 470MHz） | JZ |
