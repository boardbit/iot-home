import mqtt from 'mqtt';
import logger from '@/lib/utils/logger';

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';

let mqttClient = null;

export function getMqttClient() {
  if (!mqttClient) {
    mqttClient = mqtt.connect(MQTT_BROKER_URL, {
      reconnectPeriod: 5000,
      connectTimeout: 30000,
    });

    mqttClient.on('connect', () => {
      logger.info('MQTT client connected to broker');
    });

    mqttClient.on('error', (error) => {
      logger.error('MQTT client error:', error);
    });

    mqttClient.on('disconnect', () => {
      logger.warn('MQTT client disconnected');
    });

    mqttClient.on('reconnect', () => {
      logger.info('MQTT client reconnecting...');
    });
  }

  return mqttClient;
}

export function publishConfig(deviceId, config) {
  const client = getMqttClient();
  const topic = `iot/thermo/${deviceId}/config`;
  const message = JSON.stringify({
    ...config,
    timestamp: Date.now(),
  });

  client.publish(topic, message, { qos: 1 }, (error) => {
    if (error) {
      logger.error(`Failed to publish config to ${topic}:`, error);
    } else {
      logger.info(`Config published to ${topic}`);
    }
  });
}

export function publishCommand(deviceId, command, params) {
  const client = getMqttClient();
  const topic = `iot/thermo/${deviceId}/command`;
  const message = JSON.stringify({
    command,
    params,
    timestamp: Date.now(),
  });

  client.publish(topic, message, { qos: 1 }, (error) => {
    if (error) {
      logger.error(`Failed to publish command to ${topic}:`, error);
    } else {
      logger.info(`Command '${command}' published to ${topic}`);
    }
  });
}

export function subscribeToDeviceData(deviceId, callback) {
  const client = getMqttClient();
  const topic = `iot/thermo/${deviceId}/data`;

  client.subscribe(topic, { qos: 1 }, (error) => {
    if (error) {
      logger.error(`Failed to subscribe to ${topic}:`, error);
    } else {
      logger.info(`Subscribed to ${topic}`);
    }
  });

  client.on('message', (receivedTopic, message) => {
    if (receivedTopic === topic) {
      try {
        const data = JSON.parse(message.toString());
        callback(data);
      } catch (error) {
        logger.error(`Failed to parse message from ${topic}:`, error);
      }
    }
  });
}
