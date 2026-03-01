/**
 * Jest 测试设置文件
 * 在所有测试运行前执行
 */

// 设置测试环境
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'mysql://root:root@livebook:3306/IotHome';
process.env.INFLUX_URL = process.env.INFLUX_URL || 'http://localhost:8086';
process.env.INFLUX_TOKEN = process.env.INFLUX_TOKEN || 'test-token';
process.env.INFLUX_ORG = process.env.INFLUX_ORG || 'IotHome';
process.env.INFLUX_BUCKET = process.env.INFLUX_BUCKET || 'test_bucket';
process.env.MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';

// 全局测试超时
jest.setTimeout(10000);

// 全局 beforeAll
beforeAll(async () => {
  // 可以在这里设置测试数据库连接等
  console.log('\n🧪 开始运行测试...\n');
});

// 全局 afterAll
afterAll(async () => {
  // 清理工作
  console.log('\n✅ 测试运行完成\n');
});

// 全局 beforeEach
beforeEach(() => {
  // 每个测试前的设置
});

// 全局 afterEach
afterEach(() => {
  // 每个测试后的清理
  jest.clearAllMocks();
});
