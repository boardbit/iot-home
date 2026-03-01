import { createSwaggerSpec } from 'next-swagger-doc';

export const getApiDocs = async () => {
  const spec = createSwaggerSpec({
    apiFolder: 'src/app/api',
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'IoT Home Temperature Control API',
        version: '1.0.0',
        description: '无线温度检测控制系统 API 文档',
        contact: {
          name: 'IoT Home Team',
        },
      },
      servers: [
        {
          url: 'http://localhost:3000/api',
          description: '本地开发环境',
        },
        {
          url: 'https://api.iot-home.example.com/api',
          description: '生产环境',
        },
      ],
      tags: [
        {
          name: 'System',
          description: '系统相关接口',
        },
        {
          name: 'Devices',
          description: '设备管理接口',
        },
        {
          name: 'Telemetry',
          description: '遥测数据接口',
        },
        {
          name: 'Alarms',
          description: '告警管理接口',
        },
      ],
    },
  });

  return spec;
};
