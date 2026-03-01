-- CreateTable
CREATE TABLE `telemetry_data` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `device_id` VARCHAR(32) NOT NULL,
    `group_id` INTEGER NOT NULL,
    `sensor_id` INTEGER NOT NULL,
    `temperature` DOUBLE NOT NULL,
    `battery` INTEGER NULL,
    `signal` INTEGER NULL,
    `timestamp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `telemetry_data_device_id_idx`(`device_id`),
    INDEX `telemetry_data_timestamp_idx`(`timestamp`),
    INDEX `telemetry_data_device_id_timestamp_idx`(`device_id`, `timestamp`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `telemetry_data` ADD CONSTRAINT `telemetry_data_device_id_fkey` FOREIGN KEY (`device_id`) REFERENCES `devices`(`device_id`) ON DELETE CASCADE ON UPDATE CASCADE;
