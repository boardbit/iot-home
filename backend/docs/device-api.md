# 设备管理 API 文档

## 基础信息

- Base URL: `/api/v1/devices`
- Content-Type: `application/json`

## 接口列表

### 1. 注册设备

```
POST /api/v1/devices
```

**请求体:**
```json
{
  "deviceId": "TH001",
  "name": "测试设备01",
  "location": "实验室A区",
  "firmwareVersion": "1.0.0"
}
```

**响应:**
```json
{
  "code": 201,
  "message": "Device registered successfully",
  "data": {
    "id": 1,
    "deviceId": "TH001",
    "name": "测试设备01",
    "location": "实验室A区",
    "status": "OFFLINE",
    "firmwareVersion": "1.0.0",
    "createdAt": "2026-02-27T10:00:00.000Z"
  }
}
```

**错误响应:**
- `400`: 请求参数验证失败
- `409`: 设备 ID 已存在
- `500`: 服务器内部错误

### 2. 查询设备列表

```
GET /api/v1/devices?page=1&pageSize=20&status=ONLINE&search=实验室
```

**查询参数:**
- `page`: 页码（默认 1）
- `pageSize`: 每页数量（默认 20，最大 100）
- `status`: 设备状态过滤（可选：ONLINE, OFFLINE, ERROR, MAINTENANCE）
- `search`: 搜索关键字（匹配 name, location, deviceId）

**响应:**
```json
{
  "code": 200,
  "message": "Success",
  "data": {
    "list": [
      {
        "id": 1,
        "deviceId": "TH001",
        "name": "测试设备01",
        "location": "实验室A区",
        "status": "ONLINE",
        "firmwareVersion": "1.0.0",
        "lastSeen": "2026-02-27T10:30:00.000Z",
        "createdAt": "2026-02-27T10:00:00.000Z",
        "_count": {
          "sensorConfigs": 16
        }
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20,
    "totalPages": 1
  }
}
```

### 3. 查询设备详情

```
GET /api/v1/devices/TH001
```

**响应:**
```json
{
  "code": 200,
  "message": "Success",
  "data": {
    "id": 1,
    "deviceId": "TH001",
    "name": "测试设备01",
    "location": "实验室A区",
    "status": "ONLINE",
    "firmwareVersion": "1.0.0",
    "lastSeen": "2026-02-27T10:30:00.000Z",
    "createdAt": "2026-02-27T10:00:00.000Z",
    "sensorConfigs": [
      {
        "id": 1,
        "deviceId": "TH001",
        "groupId": 1,
        "sensorId": 1,
        "name": "传感器 1-1",
        "location": "位置 1-1",
        "enabled": true
      }
    ],
    "thresholdConfig": {
      "id": 1,
      "deviceId": "TH001",
      "ch3Threshold": 25.0,
      "ch4StartThreshold": 22.0,
      "ch4StopThreshold": 60.0,
      "ch5Trigger35": false,
      "ch5Trigger45": false,
      "ch5Trigger55": false,
      "ch5Duration": 120,
      "ch6Enabled": true,
      "hysteresis": 2.0
    },
    "alarms": []
  }
}
```

### 4. 更新设备信息

```
PUT /api/v1/devices/TH001
```

**请求体:**
```json
{
  "name": "新名称",
  "location": "新位置",
  "firmwareVersion": "1.1.0",
  "status": "MAINTENANCE"
}
```

**响应:**
```json
{
  "code": 200,
  "message": "Device updated successfully",
  "data": {
    "id": 1,
    "deviceId": "TH001",
    "name": "新名称",
    "location": "新位置",
    "status": "MAINTENANCE",
    "firmwareVersion": "1.1.0"
  }
}
```

### 5. 删除设备

```
DELETE /api/v1/devices/TH001
```

**响应:**
```json
{
  "code": 200,
  "message": "Device deleted successfully",
  "data": {
    "deviceId": "TH001",
    "deleted": true
  }
}
```

### 6. 获取设备配置

```
GET /api/v1/devices/TH001/config
```

**响应:**
```json
{
  "code": 200,
  "message": "Success",
  "data": {
    "deviceId": "TH001",
    "name": "测试设备01",
    "sensors": [...],
    "threshold": {
      "ch3Threshold": 25.0,
      "ch4StartThreshold": 22.0,
      "ch4StopThreshold": 60.0,
      "ch5Trigger35": false,
      "ch5Trigger45": false,
      "ch5Trigger55": false,
      "ch5Duration": 120,
      "ch6Enabled": true,
      "hysteresis": 2.0
    }
  }
}
```

### 7. 更新设备配置

```
POST /api/v1/devices/TH001/config
```

**请求体:**
```json
{
  "ch3Threshold": 26.0,
  "ch4StartThreshold": 20.0,
  "ch4StopThreshold": 65.0,
  "ch5Duration": 180,
  "sensors": [
    { "groupId": 1, "sensorId": 1, "name": "主传感器", "enabled": true },
    { "groupId": 1, "sensorId": 2, "name": "备用传感器", "enabled": false }
  ]
}
```

**响应:**
```json
{
  "code": 200,
  "message": "Configuration updated successfully",
  "data": {
    "id": 1,
    "deviceId": "TH001",
    "ch3Threshold": 26.0,
    "ch4StartThreshold": 20.0,
    "ch4StopThreshold": 65.0,
    "ch5Duration": 180
  }
}
```

**配置参数说明:**

| 参数 | 类型 | 范围 | 默认值 | 说明 |
|------|------|------|--------|------|
| ch3Threshold | number | -40~85℃ | 25.0 | 相对低温报警阈值 |
| ch4StartThreshold | number | -40~85℃ | 22.0 | 绝对低温启动加热阈值 |
| ch4StopThreshold | number | -40~85℃ | 60.0 | 绝对低温停止加热阈值 |
| ch5Trigger35 | boolean | true/false | false | 35℃触发滑油泵 |
| ch5Trigger45 | boolean | true/false | false | 45℃触发滑油泵 |
| ch5Trigger55 | boolean | true/false | false | 55℃触发滑油泵 |
| ch5Duration | number | 1~600秒 | 120 | 滑油泵运行时长 |
| ch6Enabled | boolean | true/false | true | 充电接触器使能 |
| hysteresis | number | 0~10℃ | 2.0 | 温度滞回值 |

**验证规则:**
- `ch4StartThreshold` 必须小于 `ch4StopThreshold`

## 错误码说明

| 状态码 | 说明 |
|--------|------|
| 200 | 请求成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 404 | 资源不存在 |
| 409 | 资源冲突 |
| 500 | 服务器内部错误 |
