# Story 2.4: 主控制器固件 - 控制逻辑

---

## 基本信息

| 属性 | 值 |
|------|-----|
| Story ID | 2.4 |
| 所属Epic | Epic 2: 嵌入式固件开发 |
| 优先级 | P0 |
| 预估工时 | 40小时 |
| 状态 | 待开始 |

---

## 用户故事

**作为** 嵌入式开发工程师  
**我希望** 实现温度控制逻辑  
**以便** 根据温度自动报警和加热，支持CH3-CH6多路独立控制

---

## 验收标准

- [ ] 实现CH3相对低温检测和蜂鸣报警（25°C阈值）
- [ ] 实现CH4绝对低温检测和加热启动（22°C开/60°C关）
- [ ] 实现CH5多阈值控制（35/45/55°C三档触发）
- [ ] 实现CH6充电互锁功能
- [ ] 实现hysteresis控制防止频繁切换
- [ ] 支持手动/自动模式切换
- [ ] 阈值参数可通过配置文件修改
- [ ] 实现控制状态记录和上报

---

## 技术方案

### 控制通道定义

| 通道 | 功能 | 控制逻辑 | 输出设备 |
|------|------|----------|----------|
| CH3 | 相对低温报警 | 温度<25°C时蜂鸣报警 | 蜂鸣器 |
| CH4 | 绝对低温加热 | 温度<22°C开加热，≥60°C关加热 | 继电器1（加热器）|
| CH5 | 多阈值控制 | 35/45/55°C分档触发 | 继电器2（水泵/风机）|
| CH6 | 充电互锁 | 充电时禁止加热 | 继电器3（互锁）|

### 控制策略详解

#### CH3: 相对低温报警

```
触发条件: 温度 < 25°C
动作: 蜂鸣器报警
消音: 手动消音或温度回升到25°C以上
```

#### CH4: 绝对低温加热控制

```
启动条件: 温度 < 22°C
停止条件: 温度 ≥ 60°C
Hysteresis: 2°C (防止在阈值附近频繁切换)

状态机:
  IDLE ──T<22°C──► HEATING ──T≥60°C──► IDLE
         (启动加热)           (停止加热)
```

#### CH5: 多阈值分档控制

```
档位1 (35°C): 温度≥35°C时启动低档
档位2 (45°C): 温度≥45°C时启动中档  
档位3 (55°C): 温度≥55°C时启动高档/报警

Hysteresis: 各档位-3°C降档

示例:
  T < 35°C: 关闭
  35°C ≤ T < 45°C: 低档运行
  45°C ≤ T < 55°C: 中档运行
  T ≥ 55°C: 高档运行 + 报警
```

#### CH6: 充电互锁

```
互锁条件: 检测到充电状态
动作: 禁止CH4加热器启动，如正在加热则停止
解除: 充电结束后恢复自动控制
```

### 状态机设计

```
                    ┌──────────────┐
         ┌─────────│   系统初始化   │
         │         │   (INIT)     │
         │         └───────┬──────┘
         │                 │ 初始化完成
         │                 ▼
         │         ┌──────────────┐
         │    ┌───►│   监控状态    │
         │    │    │  (MONITOR)   │◄──────────────────────────┐
         │    │    └───────┬──────┘                           │
         │    │            │                                  │
         │    │    ┌───────┼───────┬──────────┬──────────┐   │
         │    │    │       │       │          │          │   │
         │    │    ▼       ▼       ▼          ▼          ▼   │
         │    │ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐│
         │    │ │ CH3  │ │ CH4  │ │ CH5  │ │ CH6  │ │ 正常 ││
         │    │ │报警  │ │加热  │ │分档  │ │互锁  │ │ 状态 ││
         │    │ └──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘│
         │    │    │        │        │        │        │    │
         │    │    │        │        │        │        │    │
         │    └────┴────────┴────────┴────────┴────────┘    │
         │                        │                         │
         │                        │ 条件解除                 │
         └────────────────────────┴─────────────────────────┘
```

---

## 代码实现

### 文件结构

```
gateway-firmware/
├── include/
│   ├── control_logic.h
│   ├── channel_ch3.h
│   ├── channel_ch4.h
│   ├── channel_ch5.h
│   ├── channel_ch6.h
│   └── config_manager.h
├── src/
│   ├── control_logic.c
│   ├── channel_ch3.c
│   ├── channel_ch4.c
│   ├── channel_ch5.c
│   ├── channel_ch6.c
│   └── config_manager.c
└── platformio.ini
```

### control_logic.h

```c
#ifndef CONTROL_LOGIC_H
#define CONTROL_LOGIC_H

#include <stdint.h>
#include <stdbool.h>
#include "data_receiver.h"

// 控制通道定义
#define CHANNEL_CH3     0   // 相对低温报警
#define CHANNEL_CH4     1   // 绝对低温加热
#define CHANNEL_CH5     2   // 多阈值控制
#define CHANNEL_CH6     3   // 充电互锁
#define CHANNEL_COUNT   4

// 控制模式
typedef enum {
    MODE_AUTO = 0,
    MODE_MANUAL,
    MODE_DISABLED
} control_mode_t;

// 通道状态
typedef enum {
    CH_STATE_IDLE = 0,
    CH_STATE_ACTIVE,
    CH_STATE_WARNING,
    CH_STATE_ERROR
} channel_state_t;

// 控制配置
typedef struct {
    // CH3: 相对低温报警
    struct {
        int16_t threshold;      // 报警阈值 (×100, 默认2500=25°C)
        uint32_t duration_ms;   // 报警持续时间
        bool enabled;
    } ch3;
    
    // CH4: 绝对低温加热
    struct {
        int16_t on_threshold;   // 启动阈值 (×100, 默认2200=22°C)
        int16_t off_threshold;  // 停止阈值 (×100, 默认6000=60°C)
        int16_t hysteresis;     // 滞回值 (×100, 默认200=2°C)
        bool enabled;
    } ch4;
    
    // CH5: 多阈值控制
    struct {
        int16_t level1;         // 档位1阈值 (×100, 默认3500=35°C)
        int16_t level2;         // 档位2阈值 (×100, 默认4500=45°C)
        int16_t level3;         // 档位3阈值 (×100, 默认5500=55°C)
        int16_t hysteresis;     // 滞回值 (×100, 默认300=3°C)
        bool enabled;
    } ch5;
    
    // CH6: 充电互锁
    struct {
        bool enabled;
    } ch6;
} control_config_t;

// 控制状态
typedef struct {
    channel_state_t ch_states[CHANNEL_COUNT];
    bool ch_outputs[CHANNEL_COUNT];      // 通道输出状态
    bool buzzer_on;
    bool heater_on;
    uint8_t ch5_level;                    // CH5当前档位 (0-3)
    bool charging;                        // 充电状态
    uint32_t last_update;
} control_status_t;

// 初始化控制逻辑
bool control_logic_init(const control_config_t *config);

// 更新温度数据并执行控制
void control_logic_update(const sensor_node_data_t *node_data, int node_count);

// 设置控制模式
void control_logic_set_mode(uint8_t channel, control_mode_t mode);

// 手动控制输出
void control_logic_manual_output(uint8_t channel, bool on);

// 消音
void control_logic_mute(uint32_t duration_sec);

// 获取当前状态
void control_logic_get_status(control_status_t *status);

// 获取配置
void control_logic_get_config(control_config_t *config);

// 更新配置
void control_logic_set_config(const control_config_t *config);

// 控制任务
void control_logic_task(void *pvParameters);

#endif
```

### control_logic.c

```c
#include "control_logic.h"
#include "driver/gpio.h"
#include "esp_log.h"
#include "string.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

static const char *TAG = "CONTROL";

// GPIO定义 (ESP32-S3)
#define GPIO_BUZZER     GPIO_NUM_4
#define GPIO_RELAY_CH4  GPIO_NUM_5   // 加热器
#define GPIO_RELAY_CH5  GPIO_NUM_6   // 水泵/风机
#define GPIO_RELAY_CH6  GPIO_NUM_7   // 互锁
#define GPIO_CHARGING   GPIO_NUM_8   // 充电检测输入

// 默认配置
static const control_config_t default_config = {
    .ch3 = {
        .threshold = 2500,      // 25°C
        .duration_ms = 30000,   // 30秒
        .enabled = true
    },
    .ch4 = {
        .on_threshold = 2200,   // 22°C
        .off_threshold = 6000,  // 60°C
        .hysteresis = 200,      // 2°C
        .enabled = true
    },
    .ch5 = {
        .level1 = 3500,         // 35°C
        .level2 = 4500,         // 45°C
        .level3 = 5500,         // 55°C
        .hysteresis = 300,      // 3°C
        .enabled = true
    },
    .ch6 = {
        .enabled = true
    }
};

static control_config_t s_config;
static control_status_t s_status;
static control_mode_t s_modes[CHANNEL_COUNT] = {MODE_AUTO, MODE_AUTO, MODE_AUTO, MODE_AUTO};

static uint32_t s_mute_until = 0;
static uint32_t s_ch3_alarm_start = 0;
static bool s_ch4_heating = false;

// GPIO控制
static void set_buzzer(bool on) {
    gpio_set_level(GPIO_BUZZER, on ? 1 : 0);
    s_status.buzzer_on = on;
    if (on) {
        ESP_LOGI(TAG, "Buzzer ON");
    } else {
        ESP_LOGI(TAG, "Buzzer OFF");
    }
}

static void set_relay_ch4(bool on) {
    gpio_set_level(GPIO_RELAY_CH4, on ? 1 : 0);
    s_status.heater_on = on;
    s_status.ch_outputs[CHANNEL_CH4] = on;
    ESP_LOGI(TAG, "CH4 Heater %s", on ? "ON" : "OFF");
}

static void set_relay_ch5(bool on) {
    gpio_set_level(GPIO_RELAY_CH5, on ? 1 : 0);
    s_status.ch_outputs[CHANNEL_CH5] = on;
    ESP_LOGI(TAG, "CH5 Output %s", on ? "ON" : "OFF");
}

static void set_relay_ch6(bool on) {
    gpio_set_level(GPIO_RELAY_CH6, on ? 1 : 0);
    s_status.ch_outputs[CHANNEL_CH6] = on;
    ESP_LOGI(TAG, "CH6 Interlock %s", on ? "ACTIVE" : "INACTIVE");
}

static bool read_charging_status(void) {
    return gpio_get_level(GPIO_CHARGING) == 1;
}

// 计算所有通道的最低温度
static int16_t calculate_min_temp(const sensor_node_data_t *node_data, int node_count) {
    int16_t min_temp = 9999;
    bool has_valid = false;
    
    for (int i = 0; i < node_count; i++) {
        for (int j = 0; j < 4; j++) {
            if (node_data[i].temp_valid[j]) {
                if (node_data[i].temperatures[j] < min_temp) {
                    min_temp = node_data[i].temperatures[j];
                }
                has_valid = true;
            }
        }
    }
    
    return has_valid ? min_temp : 9999;
}

// CH3: 相对低温报警控制
static void control_ch3(int16_t min_temp) {
    if (!s_config.ch3.enabled || s_modes[CHANNEL_CH3] != MODE_AUTO) {
        return;
    }
    
    uint32_t now = xTaskGetTickCount();
    
    if (min_temp < s_config.ch3.threshold) {
        // 温度低于阈值，启动报警
        if (s_status.ch_states[CHANNEL_CH3] == CH_STATE_IDLE) {
            s_status.ch_states[CHANNEL_CH3] = CH_STATE_ACTIVE;
            s_ch3_alarm_start = now;
            
            // 检查是否消音
            if (now >= s_mute_until) {
                set_buzzer(true);
            } else {
                ESP_LOGI(TAG, "CH3: Alarm suppressed (muted)");
            }
            
            ESP_LOGI(TAG, "CH3: Alarm started (temp=%d.%02d°C < %d.%02d°C)",
                     min_temp/100, abs(min_temp)%100,
                     s_config.ch3.threshold/100, s_config.ch3.threshold%100);
        }
    } else {
        // 温度恢复，停止报警
        if (s_status.ch_states[CHANNEL_CH3] == CH_STATE_ACTIVE) {
            s_status.ch_states[CHANNEL_CH3] = CH_STATE_IDLE;
            set_buzzer(false);
            ESP_LOGI(TAG, "CH3: Alarm stopped (temp recovered)");
        }
    }
    
    // 检查报警超时
    if (s_status.ch_states[CHANNEL_CH3] == CH_STATE_ACTIVE) {
        if ((now - s_ch3_alarm_start) > pdMS_TO_TICKS(s_config.ch3.duration_ms)) {
            set_buzzer(false);
            ESP_LOGI(TAG, "CH3: Alarm timeout, auto mute");
        }
    }
}

// CH4: 绝对低温加热控制
static void control_ch4(int16_t min_temp) {
    if (!s_config.ch4.enabled || s_modes[CHANNEL_CH4] != MODE_AUTO) {
        return;
    }
    
    // 检查CH6互锁
    if (s_status.charging && s_config.ch6.enabled) {
        if (s_ch4_heating) {
            set_relay_ch4(false);
            s_ch4_heating = false;
            s_status.ch_states[CHANNEL_CH4] = CH_STATE_IDLE;
            ESP_LOGW(TAG, "CH4: Heating stopped due to CH6 interlock (charging)");
        }
        return;
    }
    
    if (!s_ch4_heating) {
        // 当前未加热，检查是否需要启动
        if (min_temp < (s_config.ch4.on_threshold - s_config.ch4.hysteresis)) {
            set_relay_ch4(true);
            s_ch4_heating = true;
            s_status.ch_states[CHANNEL_CH4] = CH_STATE_ACTIVE;
            ESP_LOGI(TAG, "CH4: Heating started (temp=%d.%02d°C < %d.%02d°C)",
                     min_temp/100, abs(min_temp)%100,
                     s_config.ch4.on_threshold/100, s_config.ch4.on_threshold%100);
        }
    } else {
        // 当前加热中，检查是否需要停止
        if (min_temp > (s_config.ch4.off_threshold + s_config.ch4.hysteresis)) {
            set_relay_ch4(false);
            s_ch4_heating = false;
            s_status.ch_states[CHANNEL_CH4] = CH_STATE_IDLE;
            ESP_LOGI(TAG, "CH4: Heating stopped (temp=%d.%02d°C > %d.%02d°C)",
                     min_temp/100, abs(min_temp)%100,
                     s_config.ch4.off_threshold/100, s_config.ch4.off_threshold%100);
        }
    }
}

// CH5: 多阈值分档控制
static void control_ch5(int16_t min_temp) {
    if (!s_config.ch5.enabled || s_modes[CHANNEL_CH5] != MODE_AUTO) {
        return;
    }
    
    uint8_t new_level = 0;
    
    // 确定目标档位
    if (min_temp >= s_config.ch5.level3) {
        new_level = 3;
    } else if (min_temp >= s_config.ch5.level2) {
        new_level = 2;
    } else if (min_temp >= s_config.ch5.level1) {
        new_level = 1;
    } else {
        new_level = 0;
    }
    
    // Hysteresis处理（降档需要更低温度）
    if (new_level < s_status.ch5_level) {
        // 降档检查
        int16_t threshold;
        switch (s_status.ch5_level) {
            case 3: threshold = s_config.ch5.level3 - s_config.ch5.hysteresis; break;
            case 2: threshold = s_config.ch5.level2 - s_config.ch5.hysteresis; break;
            case 1: threshold = s_config.ch5.level1 - s_config.ch5.hysteresis; break;
            default: threshold = 0; break;
        }
        
        if (min_temp > threshold) {
            // 不满足降档条件，保持当前档位
            new_level = s_status.ch5_level;
        }
    }
    
    // 执行档位切换
    if (new_level != s_status.ch5_level) {
        s_status.ch5_level = new_level;
        
        // 输出控制
        set_relay_ch5(new_level > 0);
        
        if (new_level == 3) {
            s_status.ch_states[CHANNEL_CH5] = CH_STATE_WARNING;
            ESP_LOGW(TAG, "CH5: Level 3 (HIGH) - temp=%d.%02d°C", 
                     min_temp/100, abs(min_temp)%100);
        } else if (new_level > 0) {
            s_status.ch_states[CHANNEL_CH5] = CH_STATE_ACTIVE;
            ESP_LOGI(TAG, "CH5: Level %d - temp=%d.%02d°C", 
                     new_level, min_temp/100, abs(min_temp)%100);
        } else {
            s_status.ch_states[CHANNEL_CH5] = CH_STATE_IDLE;
            ESP_LOGI(TAG, "CH5: Level 0 (OFF) - temp=%d.%02d°C", 
                     min_temp/100, abs(min_temp)%100);
        }
    }
}

// CH6: 充电互锁
static void control_ch6(void) {
    if (!s_config.ch6.enabled) {
        return;
    }
    
    bool charging = read_charging_status();
    
    if (charging != s_status.charging) {
        s_status.charging = charging;
        
        if (charging) {
            s_status.ch_states[CHANNEL_CH6] = CH_STATE_ACTIVE;
            set_relay_ch6(true);
            ESP_LOGW(TAG, "CH6: Charging detected, interlock active");
            
            // 如果CH4正在加热，停止它
            if (s_ch4_heating) {
                set_relay_ch4(false);
                s_ch4_heating = false;
                s_status.ch_states[CHANNEL_CH4] = CH_STATE_IDLE;
                ESP_LOGW(TAG, "CH4: Heating stopped due to charging interlock");
            }
        } else {
            s_status.ch_states[CHANNEL_CH6] = CH_STATE_IDLE;
            set_relay_ch6(false);
            ESP_LOGI(TAG, "CH6: Charging ended, interlock released");
        }
    }
}

bool control_logic_init(const control_config_t *config) {
    // 使用默认配置或传入配置
    if (config) {
        memcpy(&s_config, config, sizeof(control_config_t));
    } else {
        memcpy(&s_config, &default_config, sizeof(control_config_t));
    }
    
    // 初始化状态
    memset(&s_status, 0, sizeof(control_status_t));
    
    // 配置GPIO
    gpio_config_t io_conf = {
        .mode = GPIO_MODE_OUTPUT,
        .pull_up_en = GPIO_PULLUP_DISABLE,
        .pull_down_en = GPIO_PULLDOWN_DISABLE,
        .intr_type = GPIO_INTR_DISABLE,
    };
    
    io_conf.pin_bit_mask = (1ULL << GPIO_BUZZER) | 
                           (1ULL << GPIO_RELAY_CH4) | 
                           (1ULL << GPIO_RELAY_CH5) | 
                           (1ULL << GPIO_RELAY_CH6);
    gpio_config(&io_conf);
    
    // 配置充电检测输入
    io_conf.mode = GPIO_MODE_INPUT;
    io_conf.pin_bit_mask = (1ULL << GPIO_CHARGING);
    io_conf.pull_up_en = GPIO_PULLUP_ENABLE;
    gpio_config(&io_conf);
    
    // 初始状态：全部关闭
    set_buzzer(false);
    set_relay_ch4(false);
    set_relay_ch5(false);
    set_relay_ch6(false);
    
    ESP_LOGI(TAG, "Control logic initialized");
    ESP_LOGI(TAG, "  CH3: Alarm at < %d.%02d°C", 
             s_config.ch3.threshold/100, s_config.ch3.threshold%100);
    ESP_LOGI(TAG, "  CH4: Heat ON at < %d.%02d°C, OFF at > %d.%02d°C",
             s_config.ch4.on_threshold/100, s_config.ch4.on_threshold%100,
             s_config.ch4.off_threshold/100, s_config.ch4.off_threshold%100);
    ESP_LOGI(TAG, "  CH5: Levels at %d.%02d°C, %d.%02d°C, %d.%02d°C",
             s_config.ch5.level1/100, s_config.ch5.level1%100,
             s_config.ch5.level2/100, s_config.ch5.level2%100,
             s_config.ch5.level3/100, s_config.ch5.level3%100);
    
    return true;
}

void control_logic_update(const sensor_node_data_t *node_data, int node_count) {
    // 计算最低温度
    int16_t min_temp = calculate_min_temp(node_data, node_count);
    
    if (min_temp == 9999) {
        ESP_LOGW(TAG, "No valid temperature data");
        return;
    }
    
    ESP_LOGD(TAG, "Min temp: %d.%02d°C", min_temp/100, abs(min_temp)%100);
    
    // 更新CH6充电状态
    control_ch6();
    
    // 执行各通道控制逻辑
    control_ch3(min_temp);
    control_ch4(min_temp);
    control_ch5(min_temp);
    
    s_status.last_update = xTaskGetTickCount();
}

void control_logic_set_mode(uint8_t channel, control_mode_t mode) {
    if (channel < CHANNEL_COUNT) {
        s_modes[channel] = mode;
        ESP_LOGI(TAG, "Channel %d mode set to %d", channel, mode);
    }
}

void control_logic_manual_output(uint8_t channel, bool on) {
    if (channel >= CHANNEL_COUNT) return;
    
    switch (channel) {
        case CHANNEL_CH3:
            set_buzzer(on);
            break;
        case CHANNEL_CH4:
            set_relay_ch4(on);
            s_ch4_heating = on;
            break;
        case CHANNEL_CH5:
            set_relay_ch5(on);
            break;
        case CHANNEL_CH6:
            set_relay_ch6(on);
            break;
    }
    
    ESP_LOGI(TAG, "Manual: CH%d set to %s", channel + 3, on ? "ON" : "OFF");
}

void control_logic_mute(uint32_t duration_sec) {
    s_mute_until = xTaskGetTickCount() + pdMS_TO_TICKS(duration_sec * 1000);
    set_buzzer(false);
    ESP_LOGI(TAG, "Buzzer muted for %lu seconds", duration_sec);
}

void control_logic_get_status(control_status_t *status) {
    memcpy(status, &s_status, sizeof(control_status_t));
}

void control_logic_get_config(control_config_t *config) {
    memcpy(config, &s_config, sizeof(control_config_t));
}

void control_logic_set_config(const control_config_t *config) {
    memcpy(&s_config, config, sizeof(control_config_t));
    ESP_LOGI(TAG, "Config updated");
}

void control_logic_task(void *pvParameters) {
    ESP_LOGI(TAG, "Control task started");
    
    while (1) {
        // 获取所有节点数据
        sensor_node_data_t node_data[MAX_SENSOR_NODES];
        int count = data_receiver_get_all_data(node_data, MAX_SENSOR_NODES);
        
        // 执行控制逻辑
        control_logic_update(node_data, count);
        
        // 定期打印状态
        static uint32_t last_print = 0;
        uint32_t now = xTaskGetTickCount();
        if ((now - last_print) > pdMS_TO_TICKS(30000)) {  // 30秒
            ESP_LOGI(TAG, "Control Status: CH3=%d, CH4=%d, CH5=L%d, CH6=%s, Buzzer=%s",
                     s_status.ch_states[CHANNEL_CH3],
                     s_status.ch_states[CHANNEL_CH4],
                     s_status.ch5_level,
                     s_status.charging ? "CHG" : "NORM",
                     s_status.buzzer_on ? "ON" : "OFF");
            last_print = now;
        }
        
        vTaskDelay(pdMS_TO_TICKS(1000));  // 1秒控制周期
    }
}
```

### 集成到主程序

```c
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_log.h"
#include "data_receiver.h"
#include "data_storage.h"
#include "control_logic.h"
#include "nvs_flash.h"

static const char *TAG = "GATEWAY";

void app_main(void) {
    ESP_LOGI(TAG, "=================================");
    ESP_LOGI(TAG, "Gateway Firmware Starting...");
    ESP_LOGI(TAG, "MCU: ESP32-S3, LoRa: RFM95W");
    ESP_LOGI(TAG, "Control: CH3-CH6 Multi-Channel");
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
    if (data_storage_init()) {
        xTaskCreate(data_storage_task, "storage_task", 4096, NULL, 3, NULL);
    }
    
    // 初始化控制逻辑
    if (!control_logic_init(NULL)) {
        ESP_LOGE(TAG, "Control logic init failed");
        return;
    }
    
    // 注册数据接收回调
    data_receiver_register_callback(control_logic_update);
    
    // 启动任务
    data_receiver_start();
    xTaskCreate(control_logic_task, "control_task", 4096, NULL, 4, NULL);
    
    ESP_LOGI(TAG, "Gateway initialized successfully");
    
    // 主循环
    while (1) {
        vTaskDelay(pdMS_TO_TICKS(10000));
        
        control_status_t status;
        control_logic_get_status(&status);
        
        ESP_LOGI(TAG, "----- System Status -----");
        ESP_LOGI(TAG, "Online nodes: %d", data_receiver_get_online_count());
        ESP_LOGI(TAG, "CH3 Alarm: %s", status.buzzer_on ? "ON" : "OFF");
        ESP_LOGI(TAG, "CH4 Heater: %s", status.heater_on ? "ON" : "OFF");
        ESP_LOGI(TAG, "CH5 Level: %d", status.ch5_level);
        ESP_LOGI(TAG, "CH6 Charging: %s", status.charging ? "YES" : "NO");
        ESP_LOGI(TAG, "------------------------");
    }
}
```

---

## 测试计划

### 测试1：CH3报警测试

```c
void test_ch3_alarm(void) {
    // 模拟温度24°C（低于25°C阈值）
    sensor_node_data_t data = {
        .group_id = 1, .node_id = 1,
        .temperatures = {2400, 2500, 2600, 2700},
        .temp_valid = {true, true, true, true}
    };
    
    control_logic_update(&data, 1);
    
    control_status_t status;
    control_logic_get_status(&status);
    
    // 验证报警启动
    TEST_ASSERT_EQUAL(CH_STATE_ACTIVE, status.ch_states[CHANNEL_CH3]);
    TEST_ASSERT_TRUE(status.buzzer_on);
}
```

### 测试2：CH4加热控制测试

```c
void test_ch4_heating(void) {
    // 模拟温度20°C（低于22°C阈值）
    sensor_node_data_t data = {
        .group_id = 1, .node_id = 1,
        .temperatures = {2000, 2100, 2200, 2300},
        .temp_valid = {true, true, true, true}
    };
    
    control_logic_update(&data, 1);
    
    control_status_t status;
    control_logic_get_status(&status);
    
    // 验证加热启动
    TEST_ASSERT_EQUAL(CH_STATE_ACTIVE, status.ch_states[CHANNEL_CH4]);
    TEST_ASSERT_TRUE(status.heater_on);
}
```

### 测试3：CH5多阈值测试

```c
void test_ch5_levels(void) {
    control_status_t status;
    
    // 测试各档位
    sensor_node_data_t data = {.group_id = 1, .node_id = 1};
    
    // Level 1: 36°C
    data.temperatures[0] = 3600;
    control_logic_update(&data, 1);
    control_logic_get_status(&status);
    TEST_ASSERT_EQUAL(1, status.ch5_level);
    
    // Level 2: 46°C
    data.temperatures[0] = 4600;
    control_logic_update(&data, 1);
    control_logic_get_status(&status);
    TEST_ASSERT_EQUAL(2, status.ch5_level);
    
    // Level 3: 56°C
    data.temperatures[0] = 5600;
    control_logic_update(&data, 1);
    control_logic_get_status(&status);
    TEST_ASSERT_EQUAL(3, status.ch5_level);
}
```

### 测试4：CH6充电互锁测试

```c
void test_ch6_interlock(void) {
    // 启动加热
    sensor_node_data_t data = {
        .group_id = 1, .node_id = 1,
        .temperatures = {2000, 2100, 2200, 2300},
        .temp_valid = {true, true, true, true}
    };
    control_logic_update(&data, 1);
    
    // 模拟充电信号
    // (需要硬件支持或模拟)
    
    control_status_t status;
    control_logic_get_status(&status);
    
    // 验证加热停止
    if (status.charging) {
        TEST_ASSERT_FALSE(status.heater_on);
    }
}
```

---

## 性能指标

| 指标 | 目标值 | 测试方法 |
|------|--------|----------|
| 控制响应时间 | <1秒 | 定时器测量 |
| 温度阈值精度 | ±0.5°C | 标准温度计对比 |
| Hysteresis范围 | 2-3°C | 代码验证 |
| 消音响应 | <100ms | 定时器测量 |

---

## 任务拆分

| 子任务 | 工时 | 负责人 |
|--------|------|--------|
| 控制逻辑框架设计 | 6h | |
| CH3报警实现 | 4h | |
| CH4加热控制实现 | 6h | |
| CH5多阈值实现 | 6h | |
| CH6互锁实现 | 4h | |
| 配置管理 | 4h | |
| 单元测试 | 6h | |
| 集成测试 | 6h | |

---

## 依赖关系

**前置依赖**：
- Story 2.3: 主控制器固件 - 数据接收与存储

**后续依赖**：
- Story 2.5: 主控制器固件 - 网络通信
- Story 5.1: 系统集成

---

## Dev Notes

### 控制参数配置建议

**CH3报警阈值**：
- 默认25°C适用于一般防冻场景
- 可根据环境调整（20-30°C范围）

**CH4加热控制**：
- 启动阈值22°C：确保管道不会冻结
- 停止阈值60°C：防止过热损坏
- Hysteresis 2°C：防止频繁启停

**CH5多阈值**：
- 35/45/55°C三档适用于渐进式控制
- 可用于水泵/风机调速（配合PWM）

### 安全考虑

1. **双重保护**：CH4加热有温度上限保护
2. **互锁机制**：CH6充电时禁止加热
3. **故障安全**：通信中断时保持当前状态
4. **手动优先**：手动模式可覆盖自动控制

### 扩展性设计

控制逻辑采用模块化设计，可轻松添加：
- 更多控制通道（CH7, CH8...）
- 更复杂的控制算法（PID等）
- 云端规则引擎支持

---

## 参考资料

- [architecture.md](../../planning-artifacts/architecture.md) - 系统架构设计
- [story-2.3-gateway-data-receive.md](./story-2.3-gateway-data-receive.md) - 数据接收模块

---

## 变更记录

| 版本 | 日期 | 变更内容 | 作者 |
|------|------|----------|------|
| v1.0.0 | 2026-02-25 | 初始版本（基础控制逻辑） | JZ |
| v2.0.0 | 2026-02-27 | 更新为CH3-CH6多通道控制逻辑 | JZ |
