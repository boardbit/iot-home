-- CreateTable
CREATE TABLE `devices` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `device_id` VARCHAR(32) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `location` VARCHAR(200) NULL,
    `status` ENUM('ONLINE', 'OFFLINE', 'ERROR', 'MAINTENANCE') NOT NULL DEFAULT 'OFFLINE',
    `firmware_version` VARCHAR(20) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `last_seen` DATETIME(3) NULL,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `devices_device_id_key`(`device_id`),
    INDEX `devices_status_idx`(`status`),
    INDEX `devices_last_seen_idx`(`last_seen`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sensor_configs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `device_id` VARCHAR(32) NOT NULL,
    `group_id` INTEGER NOT NULL,
    `sensor_id` INTEGER NOT NULL,
    `name` VARCHAR(100) NULL,
    `location` VARCHAR(200) NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `sensor_configs_device_id_idx`(`device_id`),
    INDEX `sensor_configs_enabled_idx`(`enabled`),
    UNIQUE INDEX `sensor_configs_device_id_group_id_sensor_id_key`(`device_id`, `group_id`, `sensor_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `threshold_configs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `device_id` VARCHAR(32) NOT NULL,
    `ch3_threshold` DOUBLE NOT NULL DEFAULT 25.0,
    `ch4_start_threshold` DOUBLE NOT NULL DEFAULT 22.0,
    `ch4_stop_threshold` DOUBLE NOT NULL DEFAULT 60.0,
    `ch5_trigger_35` BOOLEAN NOT NULL DEFAULT false,
    `ch5_trigger_45` BOOLEAN NOT NULL DEFAULT false,
    `ch5_trigger_55` BOOLEAN NOT NULL DEFAULT false,
    `ch5_duration` INTEGER NOT NULL DEFAULT 120,
    `ch6_enabled` BOOLEAN NOT NULL DEFAULT true,
    `hysteresis` DOUBLE NOT NULL DEFAULT 2.0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `threshold_configs_device_id_key`(`device_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `alarms` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `device_id` VARCHAR(32) NOT NULL,
    `type` ENUM('RELATIVE_LOW', 'ABSOLUTE_LOW', 'DEVICE_OFFLINE', 'SENSOR_ERROR', 'HEATING_TIMEOUT') NOT NULL,
    `level` ENUM('WARNING', 'CRITICAL') NOT NULL,
    `message` LONGTEXT NOT NULL,
    `temp_value` DOUBLE NULL,
    `threshold_value` DOUBLE NULL,
    `acknowledged` BOOLEAN NOT NULL DEFAULT false,
    `acknowledged_by` INTEGER NULL,
    `acknowledged_at` DATETIME(3) NULL,
    `resolved_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `alarms_device_id_idx`(`device_id`),
    INDEX `alarms_type_idx`(`type`),
    INDEX `alarms_acknowledged_idx`(`acknowledged`),
    INDEX `alarms_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `operation_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `device_id` VARCHAR(32) NULL,
    `user_id` INTEGER NULL,
    `action` VARCHAR(50) NOT NULL,
    `details` JSON NULL,
    `ip_address` VARCHAR(45) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `operation_logs_device_id_idx`(`device_id`),
    INDEX `operation_logs_user_id_idx`(`user_id`),
    INDEX `operation_logs_action_idx`(`action`),
    INDEX `operation_logs_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `username` VARCHAR(50) NOT NULL,
    `email` VARCHAR(100) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('ADMIN', 'OPERATOR', 'VIEWER') NOT NULL DEFAULT 'OPERATOR',
    `enabled` BOOLEAN NOT NULL DEFAULT true,
    `last_login_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_username_key`(`username`),
    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_username_idx`(`username`),
    INDEX `users_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `sensor_configs` ADD CONSTRAINT `sensor_configs_device_id_fkey` FOREIGN KEY (`device_id`) REFERENCES `devices`(`device_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `threshold_configs` ADD CONSTRAINT `threshold_configs_device_id_fkey` FOREIGN KEY (`device_id`) REFERENCES `devices`(`device_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `alarms` ADD CONSTRAINT `alarms_device_id_fkey` FOREIGN KEY (`device_id`) REFERENCES `devices`(`device_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `alarms` ADD CONSTRAINT `alarms_acknowledged_by_fkey` FOREIGN KEY (`acknowledged_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `operation_logs` ADD CONSTRAINT `operation_logs_device_id_fkey` FOREIGN KEY (`device_id`) REFERENCES `devices`(`device_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `operation_logs` ADD CONSTRAINT `operation_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
