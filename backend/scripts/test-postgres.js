import { prisma } from '../src/lib/db/prisma';

async function testPostgres() {
  console.log('🧪 测试 MySQL 连接...\n');

  try {
    // 测试连接
    const result = await prisma.$queryRaw`SELECT 1 as result`;
    console.log('✅ MySQL 连接成功');
    console.log('   测试查询结果:', result[0].result);

    // 测试查询设备
    const deviceCount = await prisma.device.count();
    console.log(`✅ 设备数量: ${deviceCount}`);

    // 测试查询用户
    const userCount = await prisma.user.count();
    console.log(`✅ 用户数量: ${userCount}`);

    // 测试查询传感器配置
    const sensorCount = await prisma.sensorConfig.count();
    console.log(`✅ 传感器配置数量: ${sensorCount}`);

    // 测试查询阈值配置
    const thresholdCount = await prisma.thresholdConfig.count();
    console.log(`✅ 阈值配置数量: ${thresholdCount}`);

    console.log('\n🎉 MySQL 测试通过!');
  } catch (err) {
    console.error('\n❌ MySQL 测试失败:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

testPostgres();
