# Story 2.1: 传感器节点固件 - 温度采集

---

## 基本信息

| 属性 | 值 |
|------|-----|
| Story ID | 2.1 |
| 所属Epic | Epic 2: 嵌入式固件开发 |
| 优先级 | P0 |
| 预估工时 | 32小时 |
| 状态 | 待开始 |

---

## 用户故事

**作为** 嵌入式开发工程师  
**我希望** 开发传感器节点的温度采集功能  
**以便** 准确读取多路DS18B20的温度数据并通过LoRa发送

---

## 验收标准

- [ ] 实现DS18B20驱动（单总线协议）
- [ ] 实现4路传感器轮询采集
- [ ] 温度精度达到±0.5°C
- [ ] 采集周期可配置（默认30秒）
- [ ] 低功耗模式（采集间隔深度睡眠）
- [ ] 支持电池电量检测
- [ ] 数据缓存（发送失败时本地存储）
- [ ] 传感器故障检测与标记

---

## 技术方案

### 硬件接口

| GPIO | 功能 | 说明 |
|------|------|------|
| GPIO5 | DATA1 | 传感器1 |
| GPIO6 | DATA2 | 传感器2 |
| GPIO7 | DATA3 | 传感器3 |
| GPIO8 | DATA4 | 传感器4 |
| ADC1_CH0 | 电池电压 | 分压检测 |

### DS18B20 通信协议

#### 初始化时序
```
主机拉低480μs → 释放 → 等待DS18B20拉低60-240μs → 释放
```

#### 写时序
```
写0：拉低60μs
写1：拉低1μs，释放，等待60μs
```

#### 读时序
```
主机拉低1μs → 释放 → 在15μs内采样
```

### 温度转换流程

```
1. 初始化单总线
2. 发送跳过ROM命令 (0xCC)
3. 发送温度转换命令 (0x44)
4. 等待转换完成 (750ms)
5. 初始化单总线
6. 发送跳过ROM命令 (0xCC)
7. 发送读暂存器命令 (0xBE)
8. 读取9字节数据
9. 解析温度值
10. CRC校验
```

---

## 代码实现

### 文件结构

```
sensor-firmware/
├── include/
│   ├── ds18b20.h
│   ├── temperature_task.h
│   ├── battery_monitor.h
│   └── config.h
├── src/
│   ├── ds18b20.c
│   ├── temperature_task.c
│   ├── battery_monitor.c
│   └── main.c
├── platformio.ini
└── CMakeLists.txt
```

### ds18b20.h

```c
#ifndef DS18B20_H
#define DS18B20_H

#include <stdint.h>
#include <stdbool.h>
#include "driver/gpio.h"

#define DS18B20_MAX_SENSORS 4
#define DS18B20_TEMP_INVALID -9999

typedef struct {
    gpio_num_t gpio;
    bool present;
    bool error;
    int16_t temperature;  // 温度值 × 100 (0.01°C)
    uint8_t error_count;
} ds18b20_t;

// 初始化DS18B20
bool ds18b20_init(ds18b20_t *sensor);

// 启动温度转换
bool ds18b20_start_conversion(ds18b20_t *sensor);

// 读取温度
bool ds18b20_read_temperature(ds18b20_t *sensor);

// 检查传感器是否存在
bool ds18b20_reset(ds18b20_t *sensor);

// 获取传感器状态字符串
const char* ds18b20_get_status_str(ds18b20_t *sensor);

#endif
```

### ds18b20.c

```c
#include "ds18b20.h"
#include "esp_rom_sys.h"
#include "freertos/FreeRTOS.h"
#include "esp_log.h"

static const char *TAG = "DS18B20";

#define DS18B20_DELAY_US(us) esp_rom_delay_us(us)

// 单总线复位
static bool ds18b20_reset_pulse(ds18b20_t *sensor) {
    gpio_set_direction(sensor->gpio, GPIO_MODE_OUTPUT);
    gpio_set_level(sensor->gpio, 0);
    DS18B20_DELAY_US(480);  // 拉低480μs
    
    gpio_set_direction(sensor->gpio, GPIO_MODE_INPUT);
    DS18B20_DELAY_US(70);   // 等待70μs
    
    bool presence = !gpio_get_level(sensor->gpio);
    DS18B20_DELAY_US(410);  // 等待恢复
    
    return presence;
}

// 写1位
static void ds18b20_write_bit(ds18b20_t *sensor, bool bit) {
    gpio_set_direction(sensor->gpio, GPIO_MODE_OUTPUT);
    gpio_set_level(sensor->gpio, 0);
    
    if (bit) {
        DS18B20_DELAY_US(6);
        gpio_set_level(sensor->gpio, 1);
        DS18B20_DELAY_US(64);
    } else {
        DS18B20_DELAY_US(60);
        gpio_set_level(sensor->gpio, 1);
        DS18B20_DELAY_US(10);
    }
}

// 读1位
static bool ds18b20_read_bit(ds18b20_t *sensor) {
    gpio_set_direction(sensor->gpio, GPIO_MODE_OUTPUT);
    gpio_set_level(sensor->gpio, 0);
    DS18B20_DELAY_US(6);
    
    gpio_set_direction(sensor->gpio, GPIO_MODE_INPUT);
    DS18B20_DELAY_US(9);
    
    bool bit = gpio_get_level(sensor->gpio);
    DS18B20_DELAY_US(55);
    
    return bit;
}

// 写1字节
static void ds18b20_write_byte(ds18b20_t *sensor, uint8_t byte) {
    for (int i = 0; i < 8; i++) {
        ds18b20_write_bit(sensor, byte & 0x01);
        byte >>= 1;
    }
}

// 读1字节
static uint8_t ds18b20_read_byte(ds18b20_t *sensor) {
    uint8_t byte = 0;
    for (int i = 0; i < 8; i++) {
        byte >>= 1;
        if (ds18b20_read_bit(sensor)) {
            byte |= 0x80;
        }
    }
    return byte;
}

// CRC校验
static uint8_t ds18b20_crc8(uint8_t *data, uint8_t len) {
    uint8_t crc = 0;
    while (len--) {
        uint8_t inbyte = *data++;
        for (int i = 8; i; i--) {
            uint8_t mix = (crc ^ inbyte) & 0x01;
            crc >>= 1;
            if (mix) crc ^= 0x8C;
            inbyte >>= 1;
        }
    }
    return crc;
}

bool ds18b20_init(ds18b20_t *sensor) {
    gpio_reset_pin(sensor->gpio);
    gpio_set_pull_mode(sensor->gpio, GPIO_PULLUP_ONLY);
    sensor->present = ds18b20_reset_pulse(sensor);
    sensor->error = false;
    sensor->error_count = 0;
    sensor->temperature = DS18B20_TEMP_INVALID;
    
    if (sensor->present) {
        ESP_LOGI(TAG, "Sensor on GPIO%d detected", sensor->gpio);
    } else {
        ESP_LOGW(TAG, "Sensor on GPIO%d not detected", sensor->gpio);
    }
    
    return sensor->present;
}

bool ds18b20_start_conversion(ds18b20_t *sensor) {
    if (!sensor->present) return false;
    
    if (!ds18b20_reset_pulse(sensor)) {
        sensor->error_count++;
        if (sensor->error_count > 3) {
            sensor->error = true;
        }
        return false;
    }
    
    ds18b20_write_byte(sensor, 0xCC);  // Skip ROM
    ds18b20_write_byte(sensor, 0x44);  // Convert T
    
    return true;
}

bool ds18b20_read_temperature(ds18b20_t *sensor) {
    if (!sensor->present) return false;
    
    if (!ds18b20_reset_pulse(sensor)) {
        sensor->error_count++;
        if (sensor->error_count > 3) {
            sensor->error = true;
        }
        return false;
    }
    
    ds18b20_write_byte(sensor, 0xCC);  // Skip ROM
    ds18b20_write_byte(sensor, 0xBE);  // Read Scratchpad
    
    uint8_t data[9];
    for (int i = 0; i < 9; i++) {
        data[i] = ds18b20_read_byte(sensor);
    }
    
    // CRC校验
    if (ds18b20_crc8(data, 8) != data[8]) {
        ESP_LOGW(TAG, "CRC error on GPIO%d", sensor->gpio);
        sensor->error_count++;
        return false;
    }
    
    // 解析温度 (12位精度)
    int16_t raw = (data[1] << 8) | data[0];
    sensor->temperature = raw * 100 / 16;  // 转换为0.01°C
    sensor->error_count = 0;
    sensor->error = false;
    
    return true;
}

bool ds18b20_reset(ds18b20_t *sensor) {
    sensor->present = ds18b20_reset_pulse(sensor);
    return sensor->present;
}

const char* ds18b20_get_status_str(ds18b20_t *sensor) {
    if (!sensor->present) return "NOT_PRESENT";
    if (sensor->error) return "ERROR";
    return "OK";
}
```

### battery_monitor.h

```c
#ifndef BATTERY_MONITOR_H
#define BATTERY_MONITOR_H

#include <stdint.h>

// 初始化电池监测
void battery_monitor_init(void);

// 读取电池电压（mV）
uint32_t battery_monitor_read_voltage(void);

// 读取电池百分比
uint8_t battery_monitor_read_percent(void);

// 检查是否低电量
bool battery_monitor_is_low(void);

// 检查是否正在充电
bool battery_monitor_is_charging(void);

#endif
```

### battery_monitor.c

```c
#include "battery_monitor.h"
#include "driver/adc.h"
#include "esp_adc_cal.h"
#include "esp_log.h"

static const char *TAG = "BATTERY";

#define ADC_CHANNEL     ADC1_CHANNEL_0
#define ADC_ATTEN       ADC_ATTEN_DB_11
#define ADC_WIDTH       ADC_WIDTH_BIT_12

// 分压电阻比例 (R1=100k, R2=100k)
#define VOLTAGE_DIVIDER 2.0f

// 电池电压范围
#define BATTERY_MIN_VOLTAGE  3000  // 3.0V
#define BATTERY_MAX_VOLTAGE  4200  // 4.2V

static esp_adc_cal_characteristics_t adc_chars;

void battery_monitor_init(void) {
    // 配置ADC
    adc1_config_width(ADC_WIDTH);
    adc1_config_channel_atten(ADC_CHANNEL, ADC_ATTEN);
    
    // 校准特性
    esp_adc_cal_characterize(ADC_UNIT_1, ADC_ATTEN, ADC_WIDTH, 1100, &adc_chars);
    
    ESP_LOGI(TAG, "Battery monitor initialized");
}

uint32_t battery_monitor_read_voltage(void) {
    // 多次采样取平均
    uint32_t adc_reading = 0;
    for (int i = 0; i < 10; i++) {
        adc_reading += adc1_get_raw(ADC_CHANNEL);
    }
    adc_reading /= 10;
    
    // 转换为电压
    uint32_t voltage = esp_adc_cal_raw_to_voltage(adc_reading, &adc_chars);
    
    // 考虑分压
    return (uint32_t)(voltage * VOLTAGE_DIVIDER);
}

uint8_t battery_monitor_read_percent(void) {
    uint32_t voltage = battery_monitor_read_voltage();
    
    if (voltage <= BATTERY_MIN_VOLTAGE) return 0;
    if (voltage >= BATTERY_MAX_VOLTAGE) return 100;
    
    return (uint8_t)((voltage - BATTERY_MIN_VOLTAGE) * 100 / 
                     (BATTERY_MAX_VOLTAGE - BATTERY_MIN_VOLTAGE));
}

bool battery_monitor_is_low(void) {
    return battery_monitor_read_percent() < 20;
}

bool battery_monitor_is_charging(void) {
    // 通过检测充电芯片状态引脚
    // 具体实现取决于硬件设计
    return false;
}
```

### temperature_task.h

```c
#ifndef TEMPERATURE_TASK_H
#define TEMPERATURE_TASK_H

#include <stdint.h>
#include <stdbool.h>

#define TEMP_SENSOR_COUNT 4
#define SAMPLE_INTERVAL_MS 30000  // 默认30秒
#define TEMP_DATA_MAGIC 0xA5A5

typedef struct {
    int16_t temperatures[TEMP_SENSOR_COUNT];  // ×100
    bool valid[TEMP_SENSOR_COUNT];
    uint8_t battery_percent;
    uint32_t timestamp;
    uint16_t magic;  // 数据有效性标记
} temperature_data_t;

// 初始化温度采集任务
void temperature_task_init(void);

// 获取最新温度数据
temperature_data_t temperature_task_get_data(void);

// 设置采集间隔（毫秒）
void temperature_task_set_interval(uint32_t interval_ms);

// 获取采集间隔
uint32_t temperature_task_get_interval(void);

// 检查数据是否有效
bool temperature_task_data_valid(void);

// 获取传感器状态
void temperature_task_get_sensor_status(bool *present, bool *error);

#endif
```

### temperature_task.c

```c
#include "temperature_task.h"
#include "ds18b20.h"
#include "battery_monitor.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_log.h"
#include "esp_sleep.h"

static const char *TAG = "TEMP_TASK";

static ds18b20_t sensors[TEMP_SENSOR_COUNT] = {
    {GPIO_NUM_5, false, false, DS18B20_TEMP_INVALID, 0},
    {GPIO_NUM_6, false, false, DS18B20_TEMP_INVALID, 0},
    {GPIO_NUM_7, false, false, DS18B20_TEMP_INVALID, 0},
    {GPIO_NUM_8, false, false, DS18B20_TEMP_INVALID, 0}
};

static temperature_data_t current_data = {0};
static uint32_t sample_interval = SAMPLE_INTERVAL_MS;
static bool task_running = false;

static void temperature_task(void *pvParameters) {
    // 初始化所有传感器
    int detected_count = 0;
    for (int i = 0; i < TEMP_SENSOR_COUNT; i++) {
        sensors[i].present = ds18b20_init(&sensors[i]);
        if (sensors[i].present) {
            detected_count++;
            ESP_LOGI(TAG, "Sensor %d detected on GPIO%d", i, sensors[i].gpio);
        } else {
            ESP_LOGW(TAG, "Sensor %d not detected on GPIO%d", i, sensors[i].gpio);
        }
    }
    
    if (detected_count == 0) {
        ESP_LOGE(TAG, "No sensors detected!");
    }
    
    task_running = true;
    
    while (1) {
        uint32_t start_time = xTaskGetTickCount();
        
        // 启动所有传感器的温度转换
        for (int i = 0; i < TEMP_SENSOR_COUNT; i++) {
            if (sensors[i].present) {
                if (!ds18b20_start_conversion(&sensors[i])) {
                    ESP_LOGW(TAG, "Failed to start conversion on sensor %d", i);
                }
            }
        }
        
        // 等待转换完成 (750ms for 12-bit)
        vTaskDelay(pdMS_TO_TICKS(800));
        
        // 读取温度
        for (int i = 0; i < TEMP_SENSOR_COUNT; i++) {
            if (sensors[i].present) {
                if (ds18b20_read_temperature(&sensors[i])) {
                    current_data.temperatures[i] = sensors[i].temperature;
                    current_data.valid[i] = true;
                    ESP_LOGI(TAG, "Sensor %d: %d.%02d°C", i,
                             current_data.temperatures[i] / 100,
                             abs(current_data.temperatures[i]) % 100);
                } else {
                    current_data.valid[i] = false;
                    ESP_LOGW(TAG, "Sensor %d read failed", i);
                }
            } else {
                current_data.valid[i] = false;
                current_data.temperatures[i] = DS18B20_TEMP_INVALID;
            }
        }
        
        // 读取电池电量
        current_data.battery_percent = battery_monitor_read_percent();
        current_data.timestamp = xTaskGetTickCount();
        current_data.magic = TEMP_DATA_MAGIC;
        
        ESP_LOGI(TAG, "Battery: %d%%", current_data.battery_percent);
        
        // 计算剩余睡眠时间
        uint32_t elapsed = (xTaskGetTickCount() - start_time) * portTICK_PERIOD_MS;
        uint32_t sleep_time = sample_interval > elapsed ? sample_interval - elapsed : 1000;
        
        ESP_LOGI(TAG, "Entering light sleep for %d ms", sleep_time);
        
        // 进入轻度睡眠
        esp_sleep_enable_timer_wakeup(sleep_time * 1000);
        esp_light_sleep_start();
        
        ESP_LOGI(TAG, "Woke up from sleep");
    }
}

void temperature_task_init(void) {
    // 初始化电池监测
    battery_monitor_init();
    
    // 创建任务
    xTaskCreate(temperature_task, "temp_task", 4096, NULL, 5, NULL);
}

temperature_data_t temperature_task_get_data(void) {
    return current_data;
}

void temperature_task_set_interval(uint32_t interval_ms) {
    if (interval_ms >= 5000 && interval_ms <= 300000) {  // 5秒到5分钟
        sample_interval = interval_ms;
        ESP_LOGI(TAG, "Sample interval set to %d ms", interval_ms);
    }
}

uint32_t temperature_task_get_interval(void) {
    return sample_interval;
}

bool temperature_task_data_valid(void) {
    return current_data.magic == TEMP_DATA_MAGIC;
}

void temperature_task_get_sensor_status(bool *present, bool *error) {
    for (int i = 0; i < TEMP_SENSOR_COUNT; i++) {
        present[i] = sensors[i].present;
        error[i] = sensors[i].error;
    }
}
```

### main.c

```c
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_log.h"
#include "temperature_task.h"
#include "nvs_flash.h"

static const char *TAG = "MAIN";

void app_main(void) {
    ESP_LOGI(TAG, "=================================");
    ESP_LOGI(TAG, "Sensor Node Firmware Starting...");
    ESP_LOGI(TAG, "MCU: ESP32-C3");
    ESP_LOGI(TAG, "Sensors: DS18B20 x 4");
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
    
    ESP_LOGI(TAG, "System initialized successfully");
    
    // 主循环 - 打印系统状态
    while (1) {
        vTaskDelay(pdMS_TO_TICKS(10000));  // 每10秒打印一次状态
        
        temperature_data_t data = temperature_task_get_data();
        
        ESP_LOGI(TAG, "----- System Status -----");
        ESP_LOGI(TAG, "Battery: %d%%", data.battery_percent);
        
        for (int i = 0; i < TEMP_SENSOR_COUNT; i++) {
            if (data.valid[i]) {
                ESP_LOGI(TAG, "Sensor %d: %d.%02d°C", 
                         i, 
                         data.temperatures[i] / 100,
                         abs(data.temperatures[i]) % 100);
            } else {
                ESP_LOGW(TAG, "Sensor %d: INVALID", i);
            }
        }
        ESP_LOGI(TAG, "------------------------");
    }
}
```

### platformio.ini

```ini
[env:esp32-c3]
platform = espressif32
board = esp32-c3-devkitm-1
framework = espidf

monitor_speed = 115200
upload_speed = 921600

build_flags =
    -D CONFIG_ESP32C3_DEFAULT_CPU_FREQ_160=y
    -D CONFIG_FREERTOS_UNICORE=y

lib_deps =
    # LoRa库将在Story 2.2中添加
```

---

## 测试计划

### 单元测试

#### 测试1：DS18B20驱动测试

```c
void test_ds18b20(void) {
    ds18b20_t sensor = {GPIO_NUM_5, false, false, 0, 0};
    
    // 测试初始化
    TEST_ASSERT_TRUE(ds18b20_init(&sensor));
    TEST_ASSERT_TRUE(sensor.present);
    
    // 测试温度转换
    TEST_ASSERT_TRUE(ds18b20_start_conversion(&sensor));
    vTaskDelay(800);
    
    // 测试温度读取
    TEST_ASSERT_TRUE(ds18b20_read_temperature(&sensor));
    ESP_LOGI(TAG, "Temperature: %d.%02d C", 
             sensor.temperature / 100, 
             abs(sensor.temperature) % 100);
    
    // 温度范围检查 (-40°C ~ +85°C)
    TEST_ASSERT_INT_WITHIN(-4000, 8500, sensor.temperature);
}
```

#### 测试2：精度测试

**测试方法**：
1. 使用标准温度计作为参考
2. 在0°C（冰水混合物）、25°C（室温）、50°C（热水）三个点测试
3. 每个点测试10次，计算误差

**验收标准**：
- 误差≤±0.5°C

#### 测试3：电池监测测试

```c
void test_battery_monitor(void) {
    battery_monitor_init();
    
    uint32_t voltage = battery_monitor_read_voltage();
    uint8_t percent = battery_monitor_read_percent();
    
    ESP_LOGI(TAG, "Battery voltage: %d mV", voltage);
    ESP_LOGI(TAG, "Battery percent: %d%%", percent);
    
    // 电压范围检查
    TEST_ASSERT_UINT_WITHIN(3000, 4200, voltage);
    // 百分比范围检查
    TEST_ASSERT_UINT_WITHIN(0, 100, percent);
}
```

### 集成测试

#### 测试4：多路采集测试

```c
void test_multi_sensor(void) {
    temperature_task_init();
    vTaskDelay(3500);  // 等待一次采集完成
    
    temperature_data_t data = temperature_task_get_data();
    
    // 检查所有传感器都有有效数据
    int valid_count = 0;
    for (int i = 0; i < TEMP_SENSOR_COUNT; i++) {
        ESP_LOGI(TAG, "Sensor %d: valid=%d, temp=%d", 
                 i, data.valid[i], data.temperatures[i]);
        if (data.valid[i]) valid_count++;
    }
    
    TEST_ASSERT_GREATER_OR_EQUAL(1, valid_count);  // 至少1个传感器工作
}
```

#### 测试5：低功耗测试

**测试方法**：
1. 万用表测量工作电流
2. 计算平均功耗

**验收标准**：
- 睡眠电流<50μA
- 平均电流<100μA

---

## 性能指标

| 指标 | 目标值 | 测试方法 |
|------|--------|----------|
| 温度精度 | ±0.5°C | 与标准温度计对比 |
| 采集间隔 | 30秒（可配置5-300秒） | 代码配置 |
| 睡眠功耗 | <50μA | 万用表测量 |
| 响应时间 | <1秒 | 定时器测量 |
| 电池检测精度 | ±0.1V | 万用表对比 |

---

## 任务拆分

| 子任务 | 工时 | 负责人 |
|--------|------|--------|
| DS18B20驱动开发 | 12h | |
| 温度采集任务开发 | 10h | |
| 电池监测开发 | 4h | |
| 低功耗优化 | 4h | |
| 单元测试 | 4h | |

---

## 依赖关系

**前置依赖**：
- Story 1.3: 硬件组装与调试

**后续依赖**：
- Story 2.2: 传感器节点固件 - LoRa无线通信

---

## Dev Notes

### 低功耗设计要点

1. **深度睡眠 vs 轻度睡眠**
   - 深度睡眠：功耗最低（~20μA），但唤醒后需要重新初始化外设
   - 轻度睡眠：功耗较低（~100μA），保持外设状态，适合周期性采集
   - 本方案使用轻度睡眠，因为需要保持DS18B20的连接状态

2. **功耗优化技巧**
   ```c
   // 禁用不需要的外设
   esp_wifi_stop();  // 不使用WiFi时关闭
   
   // 降低CPU频率
   setCpuFrequencyMhz(80);  // 80MHz足够DS18B20通信
   
   // 使用定时器唤醒
   esp_sleep_enable_timer_wakeup(sleep_time_us);
   ```

### DS18B20精度配置

```c
// 配置分辨率（影响转换时间）
// 9-bit:  93.75ms,  0.5°C精度
// 10-bit: 187.5ms,  0.25°C精度
// 11-bit: 375ms,    0.125°C精度
// 12-bit: 750ms,    0.0625°C精度（默认）

// 写入配置寄存器
ds18b20_write_byte(sensor, 0x4E);  // Write Scratchpad
ds18b20_write_byte(sensor, 0x00);  // TH
ds18b20_write_byte(sensor, 0x00);  // TL
ds18b20_write_byte(sensor, 0x7F);  // Config (12-bit)
```

### 错误处理策略

1. **传感器离线检测**：连续3次读取失败标记为错误
2. **数据有效性标记**：使用magic number标记有效数据
3. **CRC校验**：每次读取都进行CRC校验

---

## 参考资料

- [architecture.md](../../planning-artifacts/architecture.md) - 系统架构设计
- [DS18B20 Datasheet](https://www.analog.com/media/en/technical-documentation/data-sheets/ds18b20.pdf)
- [ESP32-C3 Technical Reference](https://docs.espressif.com/projects/esp-idf/en/latest/esp32c3/)

---

## 变更记录

| 版本 | 日期 | 变更内容 | 作者 |
|------|------|----------|------|
| v1.0.0 | 2026-02-25 | 初始版本 | JZ |
| v2.0.0 | 2026-02-27 | 更新电池监测功能，优化低功耗设计 | JZ |
