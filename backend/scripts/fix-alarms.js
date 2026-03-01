const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixAlarms() {
  try {
    // Delete alarms with empty type
    const result = await prisma.$executeRaw`DELETE FROM alarms WHERE type = '' OR type IS NULL`;
    console.log(`Deleted ${result} invalid alarms`);
    
    // Create valid test alarms if needed
    const existingCount = await prisma.alarm.count();
    if (existingCount === 0) {
      console.log('Creating sample alarms...');
      await prisma.alarm.createMany({
        data: [
          { deviceId: 'DEV001', type: 'RELATIVE_LOW', level: 'WARNING', message: '相对低温报警: 组1传感器1温度15.2°C，比平均低5.8°C', acknowledged: false },
          { deviceId: 'DEV002', type: 'ABSOLUTE_LOW', level: 'CRITICAL', message: '绝对低温报警: 组2传感器3温度1.5°C，低于阈值3.0°C', acknowledged: false },
          { deviceId: 'DEV003', type: 'DEVICE_OFFLINE', level: 'CRITICAL', message: '设备离线超过30分钟', acknowledged: false },
          { deviceId: 'DEV001', type: 'SENSOR_ERROR', level: 'WARNING', message: '传感器通信异常: 组1传感器2', acknowledged: true, acknowledgedBy: 1 },
        ]
      });
      console.log('Sample alarms created');
    }
    
    const count = await prisma.alarm.count();
    console.log(`Total alarms: ${count}`);
    
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

fixAlarms();
