-- AlterTable
ALTER TABLE `users` ADD COLUMN `fcm_token` VARCHAR(500) NULL;

-- CreateTable
CREATE TABLE `promotions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(120) NOT NULL,
    `subtitle` VARCHAR(255) NULL,
    `image_url` VARCHAR(500) NULL,
    `action_type` VARCHAR(30) NOT NULL DEFAULT 'CATALOG',
    `action_value` VARCHAR(100) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `push_sent` BOOLEAN NOT NULL DEFAULT false,
    `start_date` DATETIME(3) NULL,
    `end_date` DATETIME(3) NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `promotions_is_active_sort_order_idx`(`is_active`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `custom_requests` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `request_number` VARCHAR(40) NOT NULL,
    `user_id` INTEGER NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `category_name` VARCHAR(50) NOT NULL,
    `scale_size` VARCHAR(50) NOT NULL,
    `finish_type` VARCHAR(40) NOT NULL DEFAULT 'FULL_COLOR',
    `budget_estimate` INTEGER NULL,
    `quoted_price` INTEGER NULL,
    `description` TEXT NOT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED',
    `admin_note` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `custom_requests_request_number_key`(`request_number`),
    INDEX `custom_requests_user_id_idx`(`user_id`),
    INDEX `custom_requests_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `custom_request_images` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `custom_request_id` INTEGER NOT NULL,
    `image_url` VARCHAR(500) NOT NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,

    INDEX `custom_request_images_custom_request_id_idx`(`custom_request_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `custom_requests` ADD CONSTRAINT `custom_requests_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `custom_request_images` ADD CONSTRAINT `custom_request_images_custom_request_id_fkey` FOREIGN KEY (`custom_request_id`) REFERENCES `custom_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
