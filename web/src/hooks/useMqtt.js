import { useEffect, useRef, useCallback, useState } from 'react';
import mqtt from 'mqtt';

export function useMqtt(options = {}) {
  const {
    brokerUrl = (import.meta.env.VITE_WS_URL) || 'ws://localhost:8083/mqtt',
    clientId = `web_${Math.random().toString(16).substr(2, 8)}`,
    username,
    password,
    onConnect,
    onDisconnect,
    onError,
  } = options;

  const clientRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState([]);

  // 连接 MQTT
  useEffect(() => {
    const client = mqtt.connect(brokerUrl, {
      clientId,
      username,
      password,
      reconnectPeriod: 5000,
      connectTimeout: 30000,
    });

    clientRef.current = client;

    client.on('connect', () => {
      console.log('MQTT connected');
      setIsConnected(true);
      onConnect?.();
    });

    client.on('disconnect', () => {
      console.log('MQTT disconnected');
      setIsConnected(false);
      onDisconnect?.();
    });

    client.on('error', (error) => {
      console.error('MQTT error:', error);
      onError?.(error);
    });

    client.on('message', (topic, payload) => {
      try {
        const data = JSON.parse(payload.toString());
        setMessages((prev) => [
          ...prev.slice(-100), // 保留最近100条
          { topic, payload: data, timestamp: Date.now() },
        ]);
      } catch (e) {
        console.error('Failed to parse MQTT message:', e);
      }
    });

    return () => {
      client.end();
    };
  }, [brokerUrl, clientId, username, password, onConnect, onDisconnect, onError]);

  // 订阅主题
  const subscribe = useCallback(
    (topic, callback) => {
      return new Promise((resolve, reject) => {
        if (!clientRef.current) {
          reject(new Error('MQTT client not initialized'));
          return;
        }

        clientRef.current.subscribe(topic, (err, granted) => {
          if (err) {
            reject(err);
          } else {
            if (callback) {
              clientRef.current?.on('message', (receivedTopic, payload) => {
                if (receivedTopic === topic) {
                  try {
                    callback(JSON.parse(payload.toString()));
                  } catch (e) {
                    console.error('Failed to parse message:', e);
                  }
                }
              });
            }
            resolve(granted || []);
          }
        });
      });
    },
    []
  );

  // 取消订阅
  const unsubscribe = useCallback((topic) => {
    return new Promise((resolve, reject) => {
      if (!clientRef.current) {
        reject(new Error('MQTT client not initialized'));
        return;
      }

      clientRef.current.unsubscribe(topic, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }, []);

  // 发布消息
  const publish = useCallback((topic, payload) => {
    return new Promise((resolve, reject) => {
      if (!clientRef.current) {
        reject(new Error('MQTT client not initialized'));
        return;
      }

      const message = typeof payload === 'string' ? payload : JSON.stringify(payload);
      clientRef.current.publish(topic, message, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }, []);

  return {
    isConnected,
    messages,
    subscribe,
    unsubscribe,
    publish,
  };
}
