-- ============================================
-- 无线温度监控系统 - Mock 数据导入
-- 来源: 前端页面中的所有 Mock 数据
-- ============================================

-- ============================================
-- 1. 用户数据 (Users)
-- ============================================

INSERT IGNORE INTO users (username, email, password_hash, role, enabled, created_at, updated_at) VALUES
('admin', 'admin@iot-home.com', '$2b$10$EpRnTzVqlHSVi3wSRYZlLu5RqGqynVjFnzdQV8GUWD8J2KJrNPbq2', 'ADMIN', true, NOW(), NOW()),
('zhangsan', 'zhangsan@iot-home.com', '$2b$10$EpRnTzVqlHSVi3wSRYZlLu5RqGqynVjFnzdQV8GUWD8J2KJrNPbq2', 'ADMIN', true, DATE_SUB(NOW(), INTERVAL 30 DAY), NOW()),
('lisi', 'lisi@iot-home.com', '$2b$10$EpRnTzVqlHSVi3wSRYZlLu5RqGqynVjFnzdQV8GUWD8J2KJrNPbq2', 'OPERATOR', true, DATE_SUB(NOW(), INTERVAL 20 DAY), NOW()),
('wangwu', 'wangwu@iot-home.com', '$2b$10$EpRnTzVqlHSVi3wSRYZlLu5RqGqynVjFnzdQV8GUWD8J2KJrNPbq2', 'OPERATOR', true, DATE_SUB(NOW(), INTERVAL 15 DAY), NOW()),
('zhaoliu', 'zhaoliu@iot-home.com', '$2b$10$EpRnTzVqlHSVi3wSRYZlLu5RqGqynVjFnzdQV8GUWD8J2KJrNPbq2', 'VIEWER', true, DATE_SUB(NOW(), INTERVAL 10 DAY), NOW()),
('sunqi', 'sunqi@iot-home.com', '$2b$10$EpRnTzVqlHSVi3wSRYZlLu5RqGqynVjFnzdQV8GUWD8J2KJrNPbq2', 'VIEWER', false, DATE_SUB(NOW(), INTERVAL 5 DAY), NOW());

-- ============================================
-- 2. 设备数据 (Devices)
-- ============================================

INSERT IGNORE INTO devices (device_id, name, location, status, firmware_version, last_seen, created_at, updated_at) VALUES
('TH001', '温度传感器组 A', '机房 A - 主控室', 'ONLINE', 'v1.2.3', NOW(), DATE_SUB(NOW(), INTERVAL 60 DAY), NOW()),
('TH002', '温度传感器组 B', '机房 B - 配电室', 'ONLINE', 'v1.2.3', NOW(), DATE_SUB(NOW(), INTERVAL 55 DAY), NOW()),
('TH003', '温度传感器组 C', '机房 C - 空调机房', 'OFFLINE', 'v1.2.2', DATE_SUB(NOW(), INTERVAL 2 HOUR), DATE_SUB(NOW(), INTERVAL 50 DAY), NOW()),
('TH004', '温度传感器组 D', '机房 D - 备用机房', 'ONLINE', 'v1.2.3', NOW(), DATE_SUB(NOW(), INTERVAL 45 DAY), NOW()),
('TH005', '温度传感器组 E', '机房 E - 实验室', 'MAINTENANCE', 'v1.2.1', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 40 DAY), NOW()),
('TH006', '温度传感器组 F', '机房 F - 仓库', 'ERROR', 'v1.2.0', DATE_SUB(NOW(), INTERVAL 30 MINUTE), DATE_SUB(NOW(), INTERVAL 35 DAY), NOW());

-- ============================================
-- 3. 传感器配置 (Sensor Configs)
-- ============================================

-- TH001 的 16 个传感器 (4组 x 4通道)
INSERT IGNORE INTO sensor_configs (device_id, group_id, sensor_id, name, location, enabled, created_at, updated_at) VALUES
('TH001', 1, 1, '传感器组 A-通道1', '机柜A1-进风口', true, NOW(), NOW()),
('TH001', 1, 2, '传感器组 A-通道2', '机柜A1-出风口', true, NOW(), NOW()),
('TH001', 1, 3, '传感器组 A-通道3', '机柜A2-进风口', true, NOW(), NOW()),
('TH001', 1, 4, '传感器组 A-通道4', '机柜A2-出风口', true, NOW(), NOW()),
('TH001', 2, 1, '传感器组 B-通道1', '机柜B1-进风口', true, NOW(), NOW()),
('TH001', 2, 2, '传感器组 B-通道2', '机柜B1-出风口', true, NOW(), NOW()),
('TH001', 2, 3, '传感器组 B-通道3', '机柜B2-进风口', true, NOW(), NOW()),
('TH001', 2, 4, '传感器组 B-通道4', '机柜B2-出风口', true, NOW(), NOW()),
('TH001', 3, 1, '传感器组 C-通道1', '空调回风口', true, NOW(), NOW()),
('TH001', 3, 2, '传感器组 C-通道2', '空调出风口', true, NOW(), NOW()),
('TH001', 3, 3, '传感器组 C-通道3', '机房角落1', true, NOW(), NOW()),
('TH001', 3, 4, '传感器组 C-通道4', '机房角落2', true, NOW(), NOW()),
('TH001', 4, 1, '传感器组 D-通道1', '窗户附近', true, NOW(), NOW()),
('TH001', 4, 2, '传感器组 D-通道2', '门附近', true, NOW(), NOW()),
('TH001', 4, 3, '传感器组 D-通道3', '天花板', true, NOW(), NOW()),
('TH001', 4, 4, '传感器组 D-通道4', '地板下', true, NOW(), NOW());

-- TH002 的 16 个传感器
INSERT IGNORE INTO sensor_configs (device_id, group_id, sensor_id, name, location, enabled, created_at, updated_at) VALUES
('TH002', 1, 1, '配电柜1-上', '配电室北侧', true, NOW(), NOW()),
('TH002', 1, 2, '配电柜1-中', '配电室北侧', true, NOW(), NOW()),
('TH002', 1, 3, '配电柜1-下', '配电室北侧', true, NOW(), NOW()),
('TH002', 1, 4, '配电柜2-上', '配电室南侧', true, NOW(), NOW()),
('TH002', 2, 1, '变压器A', '变压器室', true, NOW(), NOW()),
('TH002', 2, 2, '变压器B', '变压器室', true, NOW(), NOW()),
('TH002', 2, 3, '电容柜', '电容室', true, NOW(), NOW()),
('TH002', 2, 4, 'UPS主机', 'UPS室', true, NOW(), NOW()),
('TH002', 3, 1, '电池组1', '电池室A', true, NOW(), NOW()),
('TH002', 3, 2, '电池组2', '电池室A', true, NOW(), NOW()),
('TH002', 3, 3, '电池组3', '电池室B', true, NOW(), NOW()),
('TH002', 3, 4, '电池组4', '电池室B', true, NOW(), NOW()),
('TH002', 4, 1, '配电室环境1', '配电室东侧', true, NOW(), NOW()),
('TH002', 4, 2, '配电室环境2', '配电室西侧', true, NOW(), NOW()),
('TH002', 4, 3, '配电室环境3', '配电室南侧', true, NOW(), NOW()),
('TH002', 4, 4, '配电室环境4', '配电室北侧', true, NOW(), NOW());

-- TH003 (离线设备) 的传感器
INSERT IGNORE INTO sensor_configs (device_id, group_id, sensor_id, name, location, enabled, created_at, updated_at) VALUES
('TH003', 1, 1, '空调1-回风', '空调机房A', true, NOW(), NOW()),
('TH003', 1, 2, '空调1-送风', '空调机房A', true, NOW(), NOW()),
('TH003', 1, 3, '空调2-回风', '空调机房B', true, NOW(), NOW()),
('TH003', 1, 4, '空调2-送风', '空调机房B', true, NOW(), NOW()),
('TH003', 2, 1, '冷通道1', '冷通道东侧', true, NOW(), NOW()),
('TH003', 2, 2, '冷通道2', '冷通道西侧', true, NOW(), NOW()),
('TH003', 2, 3, '热通道1', '热通道东侧', true, NOW(), NOW()),
('TH003', 2, 4, '热通道2', '热通道西侧', true, NOW(), NOW()),
('TH003', 3, 1, '精密空调1', '精密空调A', true, NOW(), NOW()),
('TH003', 3, 2, '精密空调2', '精密空调B', true, NOW(), NOW()),
('TH003', 3, 3, '温湿度传感器1', '机房中心', true, NOW(), NOW()),
('TH003', 3, 4, '温湿度传感器2', '机房边缘', true, NOW(), NOW()),
('TH003', 4, 1, '室外机1', '室外平台', true, NOW(), NOW()),
('TH003', 4, 2, '室外机2', '室外平台', true, NOW(), NOW()),
('TH003', 4, 3, '冷凝器1', '冷凝器A', false, NOW(), NOW()),
('TH003', 4, 4, '冷凝器2', '冷凝器B', false, NOW(), NOW());

-- TH004 的传感器
INSERT IGNORE INTO sensor_configs (device_id, group_id, sensor_id, name, location, enabled, created_at, updated_at) VALUES
('TH004', 1, 1, '备用机柜1', '备用机房A区', true, NOW(), NOW()),
('TH004', 1, 2, '备用机柜2', '备用机房A区', true, NOW(), NOW()),
('TH004', 1, 3, '备用机柜3', '备用机房B区', true, NOW(), NOW()),
('TH004', 1, 4, '备用机柜4', '备用机房B区', true, NOW(), NOW()),
('TH004', 2, 1, '测试机柜1', '测试区1', true, NOW(), NOW()),
('TH004', 2, 2, '测试机柜2', '测试区1', true, NOW(), NOW()),
('TH004', 2, 3, '测试机柜3', '测试区2', true, NOW(), NOW()),
('TH004', 2, 4, '测试机柜4', '测试区2', true, NOW(), NOW()),
('TH004', 3, 1, '开发机柜1', '开发区', true, NOW(), NOW()),
('TH004', 3, 2, '开发机柜2', '开发区', true, NOW(), NOW()),
('TH004', 3, 3, '开发机柜3', '开发区', true, NOW(), NOW()),
('TH004', 3, 4, '开发机柜4', '开发区', true, NOW(), NOW()),
('TH004', 4, 1, '存储机柜1', '存储区', true, NOW(), NOW()),
('TH004', 4, 2, '存储机柜2', '存储区', true, NOW(), NOW()),
('TH004', 4, 3, '网络机柜1', '网络区', true, NOW(), NOW()),
('TH004', 4, 4, '网络机柜2', '网络区', true, NOW(), NOW());

-- ============================================
-- 4. 阈值配置 (Threshold Configs)
-- ============================================

INSERT IGNORE INTO threshold_configs (
  device_id, ch3_threshold, ch4_start_threshold, ch4_stop_threshold,
  ch5_trigger_35, ch5_trigger_45, ch5_trigger_55, ch5_duration, ch6_enabled, hysteresis, created_at, updated_at
) VALUES
('TH001', 25.0, 22.0, 60.0, false, false, false, 120, true, 2.0, NOW(), NOW()),
('TH002', 25.0, 22.0, 60.0, true, false, false, 120, true, 2.0, NOW(), NOW()),
('TH003', 25.0, 22.0, 60.0, false, true, false, 120, true, 2.0, NOW(), NOW()),
('TH004', 25.0, 22.0, 60.0, false, false, true, 120, true, 2.0, NOW(), NOW()),
('TH005', 25.0, 22.0, 60.0, false, false, false, 120, false, 2.0, NOW(), NOW()),
('TH006', 25.0, 22.0, 60.0, false, false, false, 120, true, 2.0, NOW(), NOW());

-- ============================================
-- 5. 告警记录 (Alarms) - 来自 useAlarms.js mock
-- ============================================

INSERT IGNORE INTO alarms (device_id, type, level, message, temp_value, threshold_value, acknowledged, acknowledged_by, acknowledged_at, resolved_at, created_at) VALUES
-- 未确认告警 (严重)
('TH001', 'ABSOLUTE_LOW', 'CRITICAL', '温度过低: 16.2°C (阈值: 18°C)', 16.2, 18.0, false, NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 2 HOUR)),
('TH002', 'DEVICE_OFFLINE', 'CRITICAL', '设备离线超过 5 分钟', NULL, NULL, false, NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 3 HOUR)),
('TH003', 'TEMPERATURE_HIGH', 'CRITICAL', '温度过高: 32.5°C (阈值: 30°C)', 32.5, 30.0, false, NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 1 HOUR)),

-- 已确认告警
('TH001', 'BATTERY_LOW', 'WARNING', '电量不足: 15% (阈值: 20%)', NULL, 20.0, true, 1, DATE_SUB(NOW(), INTERVAL 4 HOUR), NULL, DATE_SUB(NOW(), INTERVAL 5 HOUR)),
('TH002', 'TEMPERATURE_LOW', 'WARNING', '温度过低: 17.8°C (阈值: 18°C)', 17.8, 18.0, true, 1, DATE_SUB(NOW(), INTERVAL 6 HOUR), NULL, DATE_SUB(NOW(), INTERVAL 7 HOUR)),
('TH004', 'SENSOR_ERROR', 'WARNING', '传感器通信故障', NULL, NULL, true, 2, DATE_SUB(NOW(), INTERVAL 8 HOUR), NULL, DATE_SUB(NOW(), INTERVAL 9 HOUR)),

-- 已解决告警
('TH001', 'TEMPERATURE_HIGH', 'CRITICAL', '温度过高: 31.2°C (阈值: 30°C)', 31.2, 30.0, true, 1, DATE_SUB(NOW(), INTERVAL 24 HOUR), DATE_SUB(NOW(), INTERVAL 22 HOUR), DATE_SUB(NOW(), INTERVAL 25 HOUR)),
('TH003', 'BATTERY_LOW', 'INFO', '电量不足: 18% (阈值: 20%)', NULL, 20.0, true, 2, DATE_SUB(NOW(), INTERVAL 12 HOUR), DATE_SUB(NOW(), INTERVAL 10 HOUR), DATE_SUB(NOW(), INTERVAL 14 HOUR)),
('TH002', 'HEATING_TIMEOUT', 'WARNING', '加热超时，请检查设备', NULL, NULL, true, 1, DATE_SUB(NOW(), INTERVAL 48 HOUR), DATE_SUB(NOW(), INTERVAL 46 HOUR), DATE_SUB(NOW(), INTERVAL 50 HOUR)),

-- 更多历史告警
('TH001', 'RELATIVE_LOW', 'WARNING', '相对低温报警: 20.5°C (低于平均值)', 20.5, 22.0, true, 1, DATE_SUB(NOW(), INTERVAL 72 HOUR), DATE_SUB(NOW(), INTERVAL 70 HOUR), DATE_SUB(NOW(), INTERVAL 74 HOUR)),
('TH004', 'ABSOLUTE_LOW', 'CRITICAL', '温度过低: 15.8°C (阈值: 18°C)', 15.8, 18.0, false, NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 30 MINUTE)),
('TH005', 'DEVICE_OFFLINE', 'CRITICAL', '设备离线超过 5 分钟', NULL, NULL, false, NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 6 HOUR)),
('TH006', 'SENSOR_ERROR', 'WARNING', '传感器数据异常', NULL, NULL, true, 3, DATE_SUB(NOW(), INTERVAL 10 HOUR), NULL, DATE_SUB(NOW(), INTERVAL 11 HOUR));

-- ============================================
-- 6. 操作日志 (Operation Logs) - 来自 Profile.jsx 和 useSettings.js
-- ============================================

INSERT IGNORE INTO operation_logs (device_id, user_id, action, details, ip_address, created_at) VALUES
-- 管理员(admin)的操作日志
(NULL, 1, '登录系统', JSON_OBJECT('message', '用户登录成功'), '192.168.1.100', DATE_SUB(NOW(), INTERVAL 10 MINUTE)),
('TH001', 1, '修改阈值', JSON_OBJECT('message', '修改设备 TH001 的 CH3 阈值为 25°C'), '192.168.1.100', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
('TH001', 1, '确认告警', JSON_OBJECT('message', '确认告警 ALM-001 温度过低'), '192.168.1.100', DATE_SUB(NOW(), INTERVAL 3 HOUR)),
(NULL, 1, '导出数据', JSON_OBJECT('message', '导出历史温度数据'), '192.168.1.100', DATE_SUB(NOW(), INTERVAL 5 HOUR)),
(NULL, 1, '更新设置', JSON_OBJECT('message', '更新系统通知设置'), '192.168.1.100', DATE_SUB(NOW(), INTERVAL 6 HOUR)),
('TH002', 1, '重启设备', JSON_OBJECT('message', '远程重启设备 TH002'), '192.168.1.101', DATE_SUB(NOW(), INTERVAL 8 HOUR)),
(NULL, 1, '添加用户', JSON_OBJECT('message', '添加新用户 lisi'), '192.168.1.100', DATE_SUB(NOW(), INTERVAL 24 HOUR)),
(NULL, 1, '修改密码', JSON_OBJECT('message', '修改个人密码'), '192.168.1.100', DATE_SUB(NOW(), INTERVAL 48 HOUR)),

-- 操作员(lisi)的操作日志
(NULL, 3, '登录系统', JSON_OBJECT('message', '用户登录成功'), '192.168.1.102', DATE_SUB(NOW(), INTERVAL 15 MINUTE)),
('TH003', 3, '确认告警', JSON_OBJECT('message', '确认告警 ALM-003 设备离线'), '192.168.1.102', DATE_SUB(NOW(), INTERVAL 1 HOUR)),
('TH001', 3, '修改阈值', JSON_OBJECT('message', '调整 CH4 启动阈值'), '192.168.1.102', DATE_SUB(NOW(), INTERVAL 4 HOUR)),
(NULL, 3, '导出数据', JSON_OBJECT('message', '导出告警记录'), '192.168.1.102', DATE_SUB(NOW(), INTERVAL 12 HOUR)),

-- 操作员(wangwu)的操作日志
(NULL, 4, '登录系统', JSON_OBJECT('message', '用户登录成功'), '192.168.1.103', DATE_SUB(NOW(), INTERVAL 30 MINUTE)),
('TH004', 4, '确认告警', JSON_OBJECT('message', '确认温度告警'), '192.168.1.103', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(NULL, 4, '更新设置', JSON_OBJECT('message', '修改个人设置'), '192.168.1.103', DATE_SUB(NOW(), INTERVAL 10 HOUR)),

-- 观察员(zhaoliu)的操作日志 (只读权限，主要是查看)
(NULL, 5, '登录系统', JSON_OBJECT('message', '用户登录成功'), '192.168.1.104', DATE_SUB(NOW(), INTERVAL 1 HOUR)),
(NULL, 5, '导出数据', JSON_OBJECT('message', '导出温度报表'), '192.168.1.104', DATE_SUB(NOW(), INTERVAL 3 HOUR)),

-- 更多历史日志
(NULL, 2, '登录系统', JSON_OBJECT('message', '用户登录成功'), '10.0.0.50', DATE_SUB(NOW(), INTERVAL 2 DAY)),
('TH005', 2, '重启设备', JSON_OBJECT('message', '维护重启设备'), '10.0.0.50', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(NULL, 2, '添加用户', JSON_OBJECT('message', '添加操作员 wangwu'), '10.0.0.50', DATE_SUB(NOW(), INTERVAL 5 DAY)),
('TH006', 1, '修改阈值', JSON_OBJECT('message', '调整滑油泵触发阈值'), '192.168.1.100', DATE_SUB(NOW(), INTERVAL 4 DAY)),
(NULL, 1, '更新设置', JSON_OBJECT('message', '配置邮件通知'), '192.168.1.100', DATE_SUB(NOW(), INTERVAL 6 DAY)),
('TH001', 3, '重启设备', JSON_OBJECT('message', '计划内重启'), '192.168.1.102', DATE_SUB(NOW(), INTERVAL 7 DAY)),
(NULL, 4, '修改密码', JSON_OBJECT('message', '定期密码更新'), '192.168.1.103', DATE_SUB(NOW(), INTERVAL 8 DAY));

-- ============================================
-- 7. 更新用户最后登录时间
-- ============================================

UPDATE users SET last_login_at = DATE_SUB(NOW(), INTERVAL 10 MINUTE) WHERE id = 1;
UPDATE users SET last_login_at = DATE_SUB(NOW(), INTERVAL 2 DAY) WHERE id = 2;
UPDATE users SET last_login_at = DATE_SUB(NOW(), INTERVAL 15 MINUTE) WHERE id = 3;
UPDATE users SET last_login_at = DATE_SUB(NOW(), INTERVAL 30 MINUTE) WHERE id = 4;
UPDATE users SET last_login_at = DATE_SUB(NOW(), INTERVAL 1 HOUR) WHERE id = 5;
UPDATE users SET last_login_at = DATE_SUB(NOW(), INTERVAL 30 DAY) WHERE id = 6;

-- ============================================
-- 导入完成统计
-- ============================================

SELECT '导入完成' as status,
       (SELECT COUNT(*) FROM users) as users_count,
       (SELECT COUNT(*) FROM devices) as devices_count,
       (SELECT COUNT(*) FROM sensor_configs) as sensors_count,
       (SELECT COUNT(*) FROM threshold_configs) as thresholds_count,
       (SELECT COUNT(*) FROM alarms) as alarms_count,
       (SELECT COUNT(*) FROM operation_logs) as logs_count;
