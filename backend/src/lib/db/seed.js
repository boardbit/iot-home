import { PrismaClient, UserRole, DeviceStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 开始种子数据...');

  // 创建默认管理员用户
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@iot-home.com',
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
    },
  });
  console.log('✅ 创建管理员用户:', admin.username);

  // 创建默认操作员用户
  const operatorPasswordHash = await bcrypt.hash('operator123', 10);
  const operator = await prisma.user.upsert({
    where: { username: 'operator' },
    update: {},
    create: {
      username: 'operator',
      email: 'operator@iot-home.com',
      passwordHash: operatorPasswordHash,
      role: UserRole.OPERATOR,
    },
  });
  console.log('✅ 创建操作员用户:', operator.username);

  // 创建只读用户
  const viewerPasswordHash = await bcrypt.hash('viewer123', 10);
  const viewer = await prisma.user.upsert({
    where: { username: 'viewer' },
    update: {},
    create: {
      username: 'viewer',
      email: 'viewer@iot-home.com',
      passwordHash: viewerPasswordHash,
      role: UserRole.VIEWER,
    },
  });
  console.log('✅ 创建只读用户:', viewer.username);

  // 创建示例设备
  const device = await prisma.device.upsert({
    where: { deviceId: 'TH001' },
    update: {},
    create: {
      deviceId: 'TH001',
      name: '测试设备01',
      location: '实验室A区',
      status: DeviceStatus.OFFLINE,
      firmwareVersion: '1.0.0',
    },
  });
  console.log('✅ 创建示例设备:', device.deviceId);

  // 创建传感器配置 (4组 x 4路 = 16个传感器)
  for (let groupId = 1; groupId <= 4; groupId++) {
    for (let sensorId = 1; sensorId <= 4; sensorId++) {
      await prisma.sensorConfig.upsert({
        where: {
          deviceId_groupId_sensorId: {
            deviceId: 'TH001',
            groupId,
            sensorId,
          },
        },
        update: {},
        create: {
          deviceId: 'TH001',
          groupId,
          sensorId,
          name: `传感器 G${groupId}-S${sensorId}`,
          location: `位置 ${groupId}-${sensorId}`,
          enabled: true,
        },
      });
    }
  }
  console.log('✅ 创建 16 个传感器配置');

  // 创建阈值配置
  await prisma.thresholdConfig.upsert({
    where: { deviceId: 'TH001' },
    update: {},
    create: {
      deviceId: 'TH001',
      ch3Threshold: 25.0,
      ch4StartThreshold: 22.0,
      ch4StopThreshold: 60.0,
      ch5Trigger35: false,
      ch5Trigger45: false,
      ch5Trigger55: false,
      ch5Duration: 120,
      ch6Enabled: true,
      hysteresis: 2.0,
    },
  });
  console.log('✅ 创建阈值配置');

  console.log('🎉 种子数据完成!');
  console.log('');
  console.log('默认用户:');
  console.log('  - 管理员: admin / admin123');
  console.log('  - 操作员: operator / operator123');
  console.log('  - 只读用户: viewer / viewer123');
}

main()
  .catch((e) => {
    console.error('❌ 种子数据失败:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
