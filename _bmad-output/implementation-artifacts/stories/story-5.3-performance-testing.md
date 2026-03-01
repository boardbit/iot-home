# Story 5.3: 性能测试

Status: ready-for-dev

---

## Story

**作为** QA 工程师  
**我希望** 执行性能测试  
**以便** 验证系统满足性能要求

---

## Acceptance Criteria

基于 Epic 5 Story 5.3 的验收标准:

1. **传感器节点功耗测试**
   - [ ] 测量睡眠模式电流（<100μA）
   - [ ] 测量采集模式电流
   - [ ] 计算电池续航时间（>1年）
   - [ ] 验证低功耗模式切换

2. **数据并发采集测试**
   - [ ] 16路传感器同时上报
   - [ ] 数据接收无丢失
   - [ ] 处理延迟<1秒

3. **控制响应时间测试**
   - [ ] 温度触发到控制输出<10秒
   - [ ] 远程命令到执行<3秒
   - [ ] 紧急停止响应<1秒

4. **网络断线恢复测试**
   - [ ] WiFi断线检测（<30秒）
   - [ ] 自动重连成功
   - [ ] 缓存数据同步完整

5. **数据存储性能测试**
   - [ ] InfluxDB写入性能（>1000点/秒）
   - [ ] 查询响应时间（<100ms）
   - [ ] 数据压缩率

---

## Tasks / Subtasks

### Task 1: 功耗测试

- [ ] 创建功耗测试脚本 `tests/performance/power-consumption.sh`
  ```bash
  #!/bin/bash
  # 功耗测试脚本

  echo "=== 传感器节点功耗测试 ==="

  # 测试睡眠模式电流
  echo "测试睡眠模式..."
  sleep_current=$(measure_current --mode=sleep --duration=60)
  echo "睡眠电流: ${sleep_current}μA"

  if (( $(echo "$sleep_current < 100" | bc -l) )); then
    echo "✅ 睡眠电流达标 (<100μA)"
  else
    echo "❌ 睡眠电流超标"
  fi

  # 计算续航时间
  # 电池容量: 2600mAh, 每天采集 2880 次 (每30秒一次)
  battery_capacity=2600  # mAh
  sleep_current_ma=$(echo "$sleep_current / 1000" | bc -l)
  daily_consumption=$(echo "$sleep_current_ma * 24 + 采集功耗" | bc)
  estimated_days=$(echo "$battery_capacity / $daily_consumption" | bc)

  echo "预估续航: ${estimated_days}天"

  if (( estimated_days > 365 )); then
    echo "✅ 续航达标 (>1年)"
  else
    echo "❌ 续航不达标"
  fi
  ```

### Task 2: 并发性能测试

- [ ] 创建数据并发测试 `tests/performance/concurrent-load.test.ts`
  ```typescript
  import { performance } from 'perf_hooks';
  import mqtt from 'mqtt';

  describe('并发性能测试', () => {
    const SENSOR_COUNT = 16;
    const TEST_DURATION = 60000; // 1分钟
    const REPORT_INTERVAL = 5000; // 5秒

    let client: mqtt.MqttClient;
    let receivedCount = 0;
    let lostCount = 0;
    let latencySum = 0;

    beforeAll((done) => {
      client = mqtt.connect('mqtt://localhost:1883');
      client.on('connect', () => {
        client.subscribe('iot/thermo/+/telemetry', done);
      });
      client.on('message', (topic, message) => {
        receivedCount++;
        const data = JSON.parse(message.toString());
        const latency = Date.now() - data.timestamp;
        latencySum += latency;
      });
    });

    afterAll(() => {
      client.end();
    });

    test('16路传感器并发上报', async () => {
      const startTime = performance.now();
      const sentTimestamps: number[] = [];

      // 模拟16路传感器同时上报
      const publishInterval = setInterval(() => {
        for (let i = 0; i < SENSOR_COUNT; i++) {
          const message = {
            deviceId: `SENSOR_${i}`,
            timestamp: Date.now(),
            temperature: 20 + Math.random() * 10,
            battery: 80 + Math.random() * 20,
          };
          client.publish(
            `iot/thermo/SENSOR_${i}/telemetry`,
            JSON.stringify(message)
          );
          sentTimestamps.push(message.timestamp);
        }
      }, 1000); // 每秒上报一次

      // 运行测试
      await new Promise((resolve) => setTimeout(resolve, TEST_DURATION));
      clearInterval(publishInterval);

      // 等待最后的数据到达
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const endTime = performance.now();
      const duration = (endTime - startTime) / 1000;

      // 计算指标
      const expectedCount = (TEST_DURATION / 1000) * SENSOR_COUNT;
      const receivedRate = (receivedCount / expectedCount) * 100;
      const avgLatency = latencySum / receivedCount;

      console.log(`\n=== 并发测试结果 ===`);
      console.log(`预期接收: ${expectedCount} 条`);
      console.log(`实际接收: ${receivedCount} 条`);
      console.log(`接收率: ${receivedRate.toFixed(2)}%`);
      console.log(`平均延迟: ${avgLatency.toFixed(2)}ms`);

      expect(receivedRate).toBeGreaterThan(99); // 丢包率<1%
      expect(avgLatency).toBeLessThan(1000); // 延迟<1秒
    });
  });
  ```

### Task 3: 响应时间测试

- [ ] 创建响应时间测试 `tests/performance/response-time.test.ts`
  ```typescript
  import { performance } from 'perf_hooks';

  describe('响应时间测试', () => {
    test('温度触发到控制输出 < 10秒', async () => {
      // 模拟温度变化
      const startTime = performance.now();
      
      // 发送低温数据（触发 CH4）
      await simulateTemperature(18); // 低于 22℃
      
      // 等待控制输出
      const pumpOn = await waitForPumpStatus(true, 10000);
      const endTime = performance.now();
      
      const responseTime = endTime - startTime;
      console.log(`CH4 响应时间: ${responseTime.toFixed(2)}ms`);
      
      expect(pumpOn).toBe(true);
      expect(responseTime).toBeLessThan(10000);
    });

    test('远程命令到执行 < 3秒', async () => {
      const startTime = performance.now();
      
      // 发送远程控制命令
      await sendRemoteCommand({ action: 'heater_on' });
      
      // 等待执行
      const heaterOn = await waitForHeaterStatus(true, 3000);
      const endTime = performance.now();
      
      const responseTime = endTime - startTime;
      console.log(`远程控制响应时间: ${responseTime.toFixed(2)}ms`);
      
      expect(heaterOn).toBe(true);
      expect(responseTime).toBeLessThan(3000);
    });

    test('紧急停止响应 < 1秒', async () => {
      const startTime = performance.now();
      
      // 发送紧急停止
      await sendEmergencyStop();
      
      // 等待所有输出关闭
      const allStopped = await waitForAllOutputsOff(1000);
      const endTime = performance.now();
      
      const responseTime = endTime - startTime;
      console.log(`紧急停止响应时间: ${responseTime.toFixed(2)}ms`);
      
      expect(allStopped).toBe(true);
      expect(responseTime).toBeLessThan(1000);
    });
  });
  ```

### Task 4: 数据库性能测试

- [ ] 创建 InfluxDB 性能测试 `tests/performance/influxdb-benchmark.ts`
  ```typescript
  import { InfluxDB, Point } from '@influxdata/influxdb-client';

  async function benchmarkInfluxDB() {
    const influxDB = new InfluxDB({
      url: 'http://localhost:8086',
      token: process.env.INFLUX_TOKEN!,
    });

    const writeApi = influxDB.getWriteApi('iot-home', 'temperature_data');
    const queryApi = influxDB.getQueryApi('iot-home');

    console.log('=== InfluxDB 性能测试 ===\n');

    // 写入性能测试
    console.log('1. 写入性能测试');
    const writeStart = Date.now();
    const batchSize = 1000;
    
    for (let i = 0; i < batchSize; i++) {
      const point = new Point('temperature_readings')
        .tag('device_id', `TEST_${i % 16}`)
        .tag('group_id', `${(i % 16) + 1}`)
        .tag('sensor_id', `${(i % 4) + 1}`)
        .floatField('temperature', 20 + Math.random() * 15)
        .intField('battery', 80 + Math.floor(Math.random() * 20));
      writeApi.writePoint(point);
    }
    
    await writeApi.flush();
    const writeTime = Date.now() - writeStart;
    const writeRate = (batchSize / writeTime) * 1000;
    
    console.log(`  写入 ${batchSize} 条数据`);
    console.log(`  耗时: ${writeTime}ms`);
    console.log(`  速率: ${writeRate.toFixed(0)} 条/秒`);
    console.log(`  状态: ${writeRate > 1000 ? '✅ 达标' : '❌ 不达标'}\n`);

    // 查询性能测试
    console.log('2. 查询性能测试');
    const query = `
      from(bucket: "temperature_data")
        |> range(start: -1h)
        |> filter(fn: (r) => r._measurement == "temperature_readings")
        |> limit(n: 1000)
    `;
    
    const queryStart = Date.now();
    const rows = await queryApi.collectRows(query);
    const queryTime = Date.now() - queryStart;
    
    console.log(`  查询 ${rows.length} 条数据`);
    console.log(`  耗时: ${queryTime}ms`);
    console.log(`  状态: ${queryTime < 100 ? '✅ 达标' : '❌ 不达标'}\n`);

    await writeApi.close();
  }

  benchmarkInfluxDB().catch(console.error);
  ```

### Task 5: 性能测试报告

- [ ] 创建性能测试报告模板 `docs/performance-report-template.md`
  ```markdown
  # 性能测试报告

  ## 测试环境

  | 项目 | 配置 |
  |:---|:---|
  | 硬件 | ESP32-S3 |
  | 传感器 | DS18B20 × 16 |
  | 数据库 | InfluxDB 2.7 |
  | 网络 | WiFi 802.11n |

  ## 测试结果

  ### 1. 功耗测试

  | 模式 | 电流 | 要求 | 结果 |
  |:|:---|:---:|:---:|
  | 睡眠模式 | XX μA | <100μA | |
  | 采集模式 | XX mA | - | |
  | 发送模式 | XX mA | - | |
  | 预估续航 | XX 天 | >365天 | |

  ### 2. 并发性能

  | 指标 | 目标 | 实际 | 结果 |
  |:|:---|:---:|:---:|
  | 数据接收率 | >99% | | |
  | 平均延迟 | <1秒 | | |
  | 最大并发 | 16路 | | |

  ### 3. 响应时间

  | 操作 | 目标 | 实际 | 结果 |
  |:|:---|:---:|:---:|
  | 温度→控制 | <10秒 | | |
  | 远程命令 | <3秒 | | |
  | 紧急停止 | <1秒 | | |

  ### 4. 数据库性能

  | 操作 | 目标 | 实际 | 结果 |
  |:|:---|:---:|:---:|
  | 写入速率 | >1000点/秒 | | |
  | 查询响应 | <100ms | | |

  ## 结论

  [性能达标/需要优化]

  ## 优化建议

  1.
  2.
  3.
  ```

---

## Dev Notes

### 测试工具

- **功耗测试**: 精密电流表、示波器
- **网络测试**: Wireshark、MQTT.fx
- **压力测试**: JMeter、k6
- **数据库**: InfluxDB 自带监控

### 性能基准

| 指标 | 基准值 | 说明 |
|:---|:---:|:---|
| 睡眠电流 | <100μA | 传感器节点 |
| 数据延迟 | <1秒 | 端到端 |
| 控制响应 | <10秒 | 温度→输出 |
| 写入速率 | >1000点/秒 | InfluxDB |

### References

- **[Source: _bmad-output/planning-artifacts/epics-and-stories.md#Epic-5-Story-5.3]**

---

**Story 状态:** ready-for-dev

**创建时间:** 2026-02-27
