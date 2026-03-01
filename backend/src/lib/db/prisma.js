import { PrismaClient } from '@prisma/client';
import logger from '@/lib/utils/logger';

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// 优雅关闭
process.on('beforeExit', async () => {
  await prisma.$disconnect();
  logger.info('Prisma Client 已断开连接');
});

// 健康检查函数
export async function checkPrismaHealth() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    logger.error('Prisma 健康检查失败', { error });
    return false;
  }
}

export default prisma;
