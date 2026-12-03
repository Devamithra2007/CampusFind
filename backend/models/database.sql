-- ========================================================
-- CampusFind Database Schema & Seed Data
-- ========================================================

CREATE DATABASE IF NOT EXISTS `campusfind`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `campusfind`;

-- --------------------------------------------------------
-- 1. Table structure for table `users`
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(100) NOT NULL,
  `student_staff_id` VARCHAR(50) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('student', 'faculty', 'staff', 'admin') NOT NULL DEFAULT 'student',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_users_email` (`email`),
  INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 2. Table structure for table `lost_items`
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `lost_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `category` VARCHAR(50) NOT NULL,
  `date_lost` DATE NOT NULL,
  `time_lost` TIME NULL,
  `location` VARCHAR(150) NOT NULL,
  `description` TEXT NOT NULL,
  `identifying_details` TEXT NULL,
  `approximate_value` VARCHAR(50) NULL,
  `contact_method` VARCHAR(50) DEFAULT 'Email',
  `image_path` VARCHAR(255) NULL,
  `status` ENUM('active', 'matched', 'claimed', 'returned', 'closed') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_lost_category` (`category`),
  INDEX `idx_lost_location` (`location`),
  INDEX `idx_lost_status` (`status`),
  INDEX `idx_lost_user_id` (`user_id`),
  CONSTRAINT `fk_lost_items_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 3. Table structure for table `found_items`
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `found_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `category` VARCHAR(50) NOT NULL,
  `date_found` DATE NOT NULL,
  `time_found` TIME NULL,
  `location` VARCHAR(150) NOT NULL,
  `description` TEXT NOT NULL,
  `identifying_details` TEXT NULL,
  `current_location` VARCHAR(150) NULL,
  `contact_method` VARCHAR(50) DEFAULT 'Email',
  `image_path` VARCHAR(255) NULL,
  `status` ENUM('active', 'matched', 'claimed', 'returned', 'closed') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_found_category` (`category`),
  INDEX `idx_found_location` (`location`),
  INDEX `idx_found_status` (`status`),
  INDEX `idx_found_user_id` (`user_id`),
  CONSTRAINT `fk_found_items_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 4. Table structure for table `claim_requests`
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `claim_requests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `item_type` ENUM('lost', 'found') NOT NULL DEFAULT 'found',
  `item_id` INT NOT NULL,
  `claimant_id` INT NOT NULL,
  `proof` TEXT NOT NULL,
  `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_claims_item` (`item_type`, `item_id`),
  INDEX `idx_claims_claimant` (`claimant_id`),
  INDEX `idx_claims_status` (`status`),
  CONSTRAINT `fk_claims_claimant`
    FOREIGN KEY (`claimant_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Seed Data: Sample Users
-- Password for all seed users is: CampusFind#2026
-- (Hash: $2a$10$yBd5kIWCJuoI6H2eKW6CZe4p9LWKTaON.61RVbndqHRlX7OxJskt6)
-- --------------------------------------------------------
INSERT INTO `users` (`id`, `full_name`, `student_staff_id`, `email`, `password`, `role`)
VALUES
  (1, 'Alex R. Chen', 'STU-2024-8841', 'alex.chen@campus.edu', '$2a$10$yBd5kIWCJuoI6H2eKW6CZe4p9LWKTaON.61RVbndqHRlX7OxJskt6', 'student'),
  (2, 'Dr. Sarah Jenkins', 'STAFF-2022-104', 'sarah.jenkins@campus.edu', '$2a$10$yBd5kIWCJuoI6H2eKW6CZe4p9LWKTaON.61RVbndqHRlX7OxJskt6', 'faculty'),
  (3, 'Officer Marcus Vance', 'ADM-2020-001', 'admin@campusfind.edu', '$2a$10$yBd5kIWCJuoI6H2eKW6CZe4p9LWKTaON.61RVbndqHRlX7OxJskt6', 'admin'),
  (4, 'Security Officer Jane Smith', 'SEC-2023-552', 'jane.smith@campus.edu', '$2a$10$yBd5kIWCJuoI6H2eKW6CZe4p9LWKTaON.61RVbndqHRlX7OxJskt6', 'staff')
ON DUPLICATE KEY UPDATE `full_name` = VALUES(`full_name`);

-- --------------------------------------------------------
-- Seed Data: Initial Found Items
-- --------------------------------------------------------
INSERT INTO `found_items` (`id`, `user_id`, `item_name`, `category`, `date_found`, `time_found`, `location`, `description`, `identifying_details`, `current_location`, `contact_method`, `image_path`, `status`)
VALUES
  (1, 4, 'Black Leather Bifold Wallet', 'Accessories', '2026-10-04', '14:30:00', 'Library', 'Minimalist genuine leather wallet found near the computer terminals. Contains campus dining pass and transit card.', 'Secret initials embossed inside the fold.', 'Campus Security Main Desk', 'Email', 'assets/images/item-wallet.svg', 'active'),
  (2, 4, 'Blue Hydro Campus Water Bottle', 'Accessories', '2026-10-05', '11:15:00', 'Canteen', '32oz double-wall insulated blue water bottle with university emblem sticker and mountain decal.', 'Specific dent mark on the lower base.', 'Student Union Office', 'Email', 'assets/images/item-bottle.svg', 'active'),
  (3, 4, 'Student ID Card – Alex R. Chen', 'Documents', '2026-10-05', '16:00:00', 'Seminar Hall', 'Official undergraduate university ID card with barcode STU-2024-8841. Handed over to Campus Security Desk.', 'Confirm student birth month or matching faculty advisor.', 'Campus Security Main Desk', 'Email', 'assets/images/item-idcard.svg', 'active'),
  (4, 2, 'Apple AirPods Pro (2nd Gen)', 'Electronics', '2026-10-03', '09:45:00', 'Sports Ground', 'White wireless earbuds in charging case with green LED indicator. Left on the upper bench in locker area.', 'Bluetooth device name as configured on iPhone / iCloud.', 'Library Reception Desk', 'Email', 'assets/images/item-earbuds.svg', 'active'),
  (5, 4, 'Charcoal Commuter Backpack', 'Bags', '2026-10-02', '13:00:00', 'Auditorium', 'Grey-charcoal water resistant backpack with teal accents. Left behind following the morning symposium.', 'List at least 2 specific notebook titles or objects inside the front pocket.', 'Campus Security Main Desk', 'Email', 'assets/images/item-backpack.svg', 'active'),
  (6, 2, 'TI-84 Plus CE Graphing Calculator', 'Electronics', '2026-10-01', '15:20:00', 'Computer Lab', 'Dark blue casing with slide cover. Has yellow test-mode label on the battery housing.', 'Silver marker name written on the slide lid.', 'Department Administrative Office', 'Email', 'assets/images/item-calculator.svg', 'active')
ON DUPLICATE KEY UPDATE `item_name` = VALUES(`item_name`);

-- --------------------------------------------------------
-- Seed Data: Sample Lost Items
-- --------------------------------------------------------
INSERT INTO `lost_items` (`id`, `user_id`, `item_name`, `category`, `date_lost`, `time_lost`, `location`, `description`, `identifying_details`, `approximate_value`, `contact_method`, `image_path`, `status`)
VALUES
  (1, 1, 'Dell XPS 13 Silver Laptop', 'Electronics', '2026-10-06', '10:15:00', 'Library', 'Silver 13-inch laptop with NASA sticker on top lid. Missing since morning study session in quiet study area.', 'Serial ending in 9821, small scratch near trackpad.', '$900', 'Email', NULL, 'active'),
  (2, 1, 'Dorm Room Key with Red Tag', 'Keys', '2026-10-07', '18:30:00', 'Hostel', 'Single brass key with red plastic tag labeled Hall B Room 304.', 'Brass key with engraved number 304.', '$15', 'Portal', NULL, 'active')
ON DUPLICATE KEY UPDATE `item_name` = VALUES(`item_name`);

-- --------------------------------------------------------
-- Seed Data: Sample Claim Request
-- --------------------------------------------------------
INSERT INTO `claim_requests` (`id`, `item_type`, `item_id`, `claimant_id`, `proof`, `status`)
VALUES
  (1, 'found', 3, 1, 'This is my student ID card STU-2024-8841. My advisor is Dr. Jenkins in Computer Science.', 'pending')
ON DUPLICATE KEY UPDATE `status` = VALUES(`status`);
