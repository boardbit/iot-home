import {
  writeTemperature,
  writeControlEvent,
  writeSystemMetric,
  queryLatestTemperature,
  flushInfluxDB,
  checkInfluxDBHealth,
} from '../src/lib/db/influxdb';

async function testInfluxDB() {
  console.log('🧪 测试 InfluxDB 连接...\n');

  try {
    // 健康检查
    const healthy = await checkInfluxDBHealth();
    if (!healthy) {
      console.error('❌ InfluxDB 健康检查失败');
      process.exit(1);
    }
    console.log('✅ InfluxDB 健康检查通过');

    // 写入测试温度数据
    const timestamp = Date.now();
    await writeTemperature('TH001', 1, 1, 22.5, 85, -45);
    await writeTemperature('TH001', 1, 2, 22.3, 83, -47);
    await writeTemperature('TH001', 1, 3, 22.6, 86, -44);
    await writeTemperature('TH001', 1, 4, 22.4, 84, -46);
    console.log('✅ 写入 4 条温度数据');

    // 写入更多组的温度数据
    for (let g = 2; g <= 4; g++) {
      for (let s = 1; s <= 4; s++) {
        const temp = 20 + Math.random() * 10; // 20-30度随机温度
        await writeTemperature('TH001', g, s, parseFloat(temp.toFixed(1)), 80 + Math.floor(Math.random() * 20), -50 + Math.floor(Math.random() * 10));
      }
    }
    console.log('✅ 写入 12 条额外温度数据 (组2-4)');

    // 写入控制事件
    await writeControlEvent('TH001', 'CH4', 'pump_on', true, 21.8);
    await writeControlEvent('TH001', 'CH4', 'pump_off', false, 60.2, 1800);
    await writeControlEvent('TH001', 'CH3', 'alarm_on', true, 24.5);
    console.log('✅ 写入 3 条控制事件');

    // 写入系统指标
    await writeSystemMetric('TH001', 'cpu', 45.5, 'percent');
    await writeSystemMetric('TH001', 'memory', 68.2, 'percent');
    console.log('✅ 写入 2 条系统指标');

    // 手动 flush
    await flushInfluxDB();
    console.log('✅ 数据已 flush 到 InfluxDB');

    // 等待数据可查询
    console.log('⏳ 等待数据可查询...');
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // 查询数据
    const results = await queryLatestTemperature('TH001', 1);
    console.log(`✅ 查询到 ${results.length} 条最新温度数据`);
    
    if (results.length > 0) {
      console.log('\n📊 示例数据:');
      console.log('   设备ID:', results[0].device_id);
      console.log('   组ID:', results[0].group_id);
      console.log('   传感器ID:', results[0].sensor_id);
      console.log('   温度:', results[0]._value, '°C');
      console.log('   时间:', results[0]._time);
    }

    console.log('\n🎉 InfluxDB 测试通过!');
  } catch (err) {
    console.error('\n❌ InfluxDB 测试失败:', err);
    process.exit(1);
  }
}

testInfluxDB();
