-- 插入管理员用户 (密码: admin123)
INSERT INTO users (username, email, password_hash, role, enabled, created_at, updated_at) 
VALUES ('admin', 'admin@iot-home.com', '$2b$10$yourhashedpassword', 'ADMIN', true, NOW(), NOW())
ON DUPLICATE KEY UPDATE updated_at = NOW();

-- 插入测试设备
INSERT INTO devices (device_id, name, location, status, firmware_version, created_at, last_seen, updated_at)
VALUES 
  ('TH001', '温度控制器 1', '机房 A', 'ONLINE', 'v1.2.3', NOW(), NOW(), NOW()),
  ('TH002', '温度控制器 2', '机房 B', 'OFFLINE', 'v1.2.0', NOW(), NULL, NOW())
ON DUPLICATE KEY UPDATE updated_at = NOW(), last_seen = VALUES(last_seen);

-- 插入传感器配置 (TH001 的 4组 x 4通道 = 16个传感器)
INSERT INTO sensor_configs (device_id, group_id, sensor_id, name, location, enabled, created_at, updated_at)
SELECT 
  'TH001',
  g.group_id,
  s.sensor_id,
  CONCAT('传感器组 ', CHAR(64 + g.group_id), '-通道', s.sensor_id),
  CONCAT('位置 ', g.group_id, '-', s.sensor_id),
  true,
  NOW(),
  NOW()
FROM (SELECT 1 AS group_id UNION SELECT 2 UNION SELECT 3 UNION SELECT 4) g
CROSS JOIN (SELECT 1 AS sensor_id UNION SELECT 2 UNION SELECT 3 UNION SELECT 4) s
ON DUPLICATE KEY UPDATE updated_at = NOW();

-- 插入阈值配置
INSERT INTO threshold_configs (
  device_id, ch3_threshold, ch4_start_threshold, ch4_stop_threshold,
  ch5_trigger_35, ch5_trigger_45, ch5_trigger_55, ch5_duration, ch6_enabled, hysteresis, created_at, updated_at
)
VALUES 
  ('TH001', 25.0, 22.0, 60.0, false, false, false, 120, true, 2.0, NOW(), NOW()),
  ('TH002', 25.0, 22.0, 60.0, false, false, false, 120, true, 2.0, NOW(), NOW())
ON DUPLICATE KEY UPDATE updated_at = NOW();
