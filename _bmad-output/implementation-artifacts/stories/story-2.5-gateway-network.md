# Story 2.5: 网关网络通信

Status: ready-for-dev

---

## Story

**作为** 嵌入式开发工程师  
**我希望** 实现网关的网络通信功能  
**以便** 将数据上传到云端并接受远程控制

---

## Acceptance Criteria

1. **WiFi连接管理**
   - [ ] 实现WiFi STA模式连接
   - [ ] 实现断线自动重连（指数退避）
   - [ ] 支持WiFi配置页面（AP模式配网）
   - [ ] 支持多WiFi配置（主备）

2. **MQTT客户端**
   - [ ] 连接MQTT Broker（EMQ X/Mosquitto）
   - [ ] 实现遗嘱消息（LWT）
   - [ ] 支持TLS加密（生产环境）
   - [ ] 断线缓存和重传

3. **数据上报**
   - [ ] 温度数据定时上报（1分钟间隔）
   - [ ] 告警事件实时上报
   - [ ] 设备状态周期性上报
   - [ ] 支持批量数据上报

4. **远程控制**
   - [ ] 订阅控制指令Topic
   - [ ] 解析并执行远程命令
   - [ ] 返回执行结果
   - [ ] 支持OTA升级指令

5. **本地Web服务**
   - [ ] 提供设备状态查询API
   - [ ] 提供配置页面（WiFi/MQTT/阈值）
   - [ ] 支持本地数据查看
   - [ ] 支持本地控制操作

6. **数据缓存**
   - [ ] 断网时缓存数据到SD卡
   - [ ] 恢复网络后自动同步
   - [ ] 缓存空间管理（循环覆盖）

---

## Tasks / Subtasks

### Task 1: WiFi连接管理

- [ ] WiFi初始化与连接
  ```cpp
  #include <WiFi.h>
  #include <Preferences.h>
  
  class WiFiManager {
  public:
      bool init() {
          WiFi.mode(WIFI_STA);
          
          // 从NVS加载配置
          Preferences prefs;
          prefs.begin("wifi", true);
          String ssid = prefs.getString("ssid", "");
          String pass = prefs.getString("pass", "");
          prefs.end();
          
          if (ssid.length() > 0) {
              return connect(ssid.c_str(), pass.c_str());
          }
          return false;
      }
      
      bool connect(const char* ssid, const char* password) {
          WiFi.begin(ssid, password);
          
          int retry = 0;
          while (WiFi.status() != WL_CONNECTED && retry < 30) {
              delay(500);
              retry++;
          }
          
          if (WiFi.status() == WL_CONNECTED) {
              // 保存配置
              Preferences prefs;
              prefs.begin("wifi", false);
              prefs.putString("ssid", ssid);
              prefs.putString("pass", password);
              prefs.end();
              return true;
          }
          return false;
      }
      
      void checkConnection() {
          if (WiFi.status() != WL_CONNECTED) {
              ESP_LOGW("WiFi", "Disconnected, reconnecting...");
              WiFi.reconnect();
          }
      }
  };
  ```

### Task 2: MQTT客户端

- [ ] MQTT连接与消息处理
  ```cpp
  #include <mqtt_client.h>
  
  class MqttClient {
  private:
      esp_mqtt_client_handle_t client;
      
  public:
      bool init(const char* broker, int port, const char* clientId) {
          esp_mqtt_client_config_t config = {};
          config.broker.address.uri = broker;
          config.broker.address.port = port;
          config.credentials.client_id = clientId;
          
          // 遗嘱消息
          config.session.last_will.topic = "iot/thermo/gateway/status";
          config.session.last_will.msg = "offline";
          config.session.last_will.qos = 1;
          config.session.last_will.retain = true;
          
          client = esp_mqtt_client_init(&config);
          esp_mqtt_client_register_event(client, ESP_EVENT_ANY_ID, 
                                         eventHandler, this);
          return esp_mqtt_client_start(client) == ESP_OK;
      }
      
      bool publish(const char* topic, const char* payload, int qos = 1) {
          return esp_mqtt_client_publish(client, topic, payload, 
                                         strlen(payload), qos, 0) >= 0;
      }
      
      bool subscribe(const char* topic, int qos = 1) {
          return esp_mqtt_client_subscribe(client, topic, qos) >= 0;
      }
      
  private:
      static void eventHandler(void* handler_args, esp_event_base_t base,
                              int32_t event_id, void* event_data) {
          auto* self = static_cast<MqttClient*>(handler_args);
          auto* event = static_cast<esp_mqtt_event_handle_t>(event_data);
          
          switch (event_id) {
              case MQTT_EVENT_CONNECTED:
                  ESP_LOGI("MQTT", "Connected");
                  // 订阅控制Topic
                  self->subscribe("iot/thermo/gateway/command");
                  self->subscribe("iot/thermo/gateway/config");
                  // 发布在线状态
                  self->publish("iot/thermo/gateway/status", "online", 1);
                  break;
                  
              case MQTT_EVENT_DATA:
                  self->handleCommand(event->topic, event->data, event->data_len);
                  break;
                  
              case MQTT_EVENT_DISCONNECTED:
                  ESP_LOGW("MQTT", "Disconnected");
                  break;
          }
      }
      
      void handleCommand(const char* topic, const char* data, int len) {
          // 解析JSON命令并执行
          // ...
      }
  };
  ```

### Task 3: Topic设计

- [ ] MQTT Topic定义
  ```yaml
  # 网关上报
  iot/thermo/gateway/telemetry      # 温度数据 (JSON)
  iot/thermo/gateway/status         # 在线状态 (online/offline)
  iot/thermo/gateway/alarm          # 告警事件
  iot/thermo/gateway/log            # 操作日志
  
  # 云端下发
  iot/thermo/gateway/command        # 控制指令
  iot/thermo/gateway/config         # 配置更新
  iot/thermo/gateway/ota            # OTA升级
  
  # 数据格式示例
  # telemetry: {"timestamp":1234567890,"device_id":"TH001","sensors":[{"group":1,"sensor":1,"temp":25.5}]}
  # command: {"action":"heater_on","channel":4}
  # config: {"ch3_threshold":25.0,"ch4_start":22.0}
  ```

### Task 4: 本地Web服务

- [ ] HTTP服务器实现
  ```cpp
  #include <esp_http_server.h>
  
  class WebServer {
  private:
      httpd_handle_t server;
      
  public:
      bool start() {
          httpd_config_t config = HTTPD_DEFAULT_CONFIG();
          config.server_port = 80;
          
          if (httpd_start(&server, &config) != ESP_OK) {
              return false;
          }
          
          // 注册URI处理器
          httpd_uri_t status_uri = {
              .uri = "/api/status",
              .method = HTTP_GET,
              .handler = handleStatus,
              .user_ctx = this
          };
          httpd_register_uri_handler(server, &status_uri);
          
          httpd_uri_t control_uri = {
              .uri = "/api/control",
              .method = HTTP_POST,
              .handler = handleControl,
              .user_ctx = this
          };
          httpd_register_uri_handler(server, &control_uri);
          
          return true;
      }
      
  private:
      static esp_err_t handleStatus(httpd_req_t* req) {
          // 返回设备状态JSON
          const char* json = R"({"status":"running","sensors":16})";
          httpd_resp_set_type(req, "application/json");
          return httpd_resp_send(req, json, strlen(json));
      }
      
      static esp_err_t handleControl(httpd_req_t* req) {
          char buf[256];
          int ret = httpd_req_recv(req, buf, sizeof(buf));
          if (ret > 0) {
              buf[ret] = '\0';
              // 解析命令并执行
              // ...
              return httpd_resp_send(req, "OK", 2);
          }
          return ESP_FAIL;
      }
  };
  ```

### Task 5: 数据缓存

- [ ] SD卡缓存实现
  ```cpp
  #include <SD.h>
  #include <ArduinoJson.h>
  
  class DataCache {
  private:
      File cacheFile;
      
  public:
      bool init() {
          if (!SD.begin()) {
              ESP_LOGE("Cache", "SD card init failed");
              return false;
          }
          return true;
      }
      
      void cacheTelemetry(const JsonDocument& doc) {
          File file = SD.open("/cache/telemetry.log", FILE_APPEND);
          if (file) {
              serializeJson(doc, file);
              file.println();
              file.close();
          }
      }
      
      void syncToCloud(MqttClient& mqtt) {
          File file = SD.open("/cache/telemetry.log", FILE_READ);
          if (!file) return;
          
          while (file.available()) {
              String line = file.readStringUntil('\n');
              if (mqtt.publish("iot/thermo/gateway/telemetry", line.c_str())) {
                  // 发送成功，继续下一条
              } else {
                  // 发送失败，保留剩余数据
                  break;
              }
          }
          file.close();
          
          // 清空已发送的数据
          SD.remove("/cache/telemetry.log");
      }
  };
  ```

---

## Dev Notes

### 网络架构

```
┌─────────────┐      LoRa      ┌─────────────┐      WiFi      ┌─────────────┐
│ 传感器节点   │◄──────────────►│    网关     │◄──────────────►│  路由器/AP  │
│ (ESP32-C3)  │   470MHz       │ (ESP32-S3)  │                └──────┬──────┘
└─────────────┘                └─────────────┘                       │
                                                                      │
                                                                      ▼
                                                              ┌─────────────┐
                                                              │ MQTT Broker │
                                                              │  (EMQ X)    │
                                                              └──────┬──────┘
                                                                     │
                                                       ┌─────────────┼─────────────┐
                                                       ▼             ▼             ▼
                                                 ┌────────┐   ┌────────┐   ┌────────┐
                                                 │后端API │   │ Web端  │   │ 移动端  │
                                                 └────────┘   └────────┘   └────────┘
```

### 通信优先级

| 数据类型 | 优先级 | 上报方式 |
|:---|:---:|:---|
| 告警事件 | P0 | 实时上报，失败缓存 |
| 控制响应 | P0 | 实时响应 |
| 温度数据 | P1 | 1分钟批量上报 |
| 设备状态 | P2 | 5分钟周期上报 |
| 日志数据 | P3 | 闲时批量上报 |

### 断网处理策略

1. **检测断网**: MQTT断开 + WiFi断开
2. **启动缓存**: 数据写入SD卡
3. **定时重连**: 每30秒尝试重连
4. **恢复同步**: 网络恢复后批量上传缓存数据
5. **缓存管理**: 循环覆盖，保留最近7天数据

### References

- **[Source: _bmad-output/planning-artifacts/architecture.md#软件架构]**
- **[Source: _bmad-output/planning-artifacts/product-requirements-document.md#通信需求]**

---

**Story 状态:** ready-for-dev

**创建时间:** 2026-02-27
