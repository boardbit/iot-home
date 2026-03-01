/**
 * 应用配置管理
 * 集中管理所有环境变量和配置项
 */

// 服务器配置
export const serverConfig = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  logLevel: process.env.LOG_LEVEL || 'debug',
};

// 数据库配置
export const databaseConfig = {
  url: process.env.DATABASE_URL || '',
};

// InfluxDB 配置
export const influxConfig = {
  url: process.env.INFLUX_URL || 'http://localhost:8086',
  token: process.env.INFLUX_TOKEN || '',
  org: process.env.INFLUX_ORG || 'iot-home',
  bucket: process.env.INFLUX_BUCKET || 'temperature_data',
};

// MQTT 配置
export const mqttConfig = {
  brokerUrl: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883',
  clientId: process.env.MQTT_CLIENT_ID || 'backend-server',
  username: process.env.MQTT_USERNAME,
  password: process.env.MQTT_PASSWORD,
};

// CORS 配置
export const corsConfig = {
  origins: process.env.CORS_ORIGINS?.split(',') || [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:5173',
    'http://localhost:5174',
  ],
};

// 验证必要的环境变量
export function validateConfig() {
  const requiredVars = [];

  // 根据当前 Story 阶段，这些配置在后续 Story 中才需要
  // Story 3.2: DATABASE_URL
  // Story 3.4: INFLUX_TOKEN
  // Story 3.5: MQTT_BROKER_URL

  const missing = requiredVars.filter((varName) => !process.env[varName]);

  if (missing.length > 0) {
    console.warn(
      `⚠️  Missing environment variables: ${missing.join(', ')}\n` +
        `Some features may not work correctly.`
    );
  } else {
    console.log('✅ All required environment variables are set');
  }
}

// 导出所有配置
export const config = {
  server: serverConfig,
  database: databaseConfig,
  influx: influxConfig,
  mqtt: mqttConfig,
  cors: corsConfig,
};

export default config;
