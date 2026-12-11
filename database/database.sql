-- ==========================================================
-- PROJET : SITE WEB DE GESTION — MAISON DE GRACE KP
-- Structure et Données de la Base de Données MySQL 8+
-- ==========================================================

CREATE DATABASE IF NOT EXISTS `maison_de_grace_kp`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `maison_de_grace_kp`;

-- ----------------------------------------------------------
-- 1. Table `users`
-- ----------------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(191) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('Administrateur', 'Responsable', 'Lecteur') NOT NULL DEFAULT 'Responsable',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_users_email` (`email`),
  INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 2. Table `wednesday_reports` (Réunions du Mercredi)
-- ----------------------------------------------------------
DROP TABLE IF EXISTS `wednesday_reports`;
CREATE TABLE `wednesday_reports` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `meeting_date` DATE NOT NULL UNIQUE,
  `women` INT UNSIGNED NOT NULL DEFAULT 0,
  `men` INT UNSIGNED NOT NULL DEFAULT 0,
  `teenagers` INT UNSIGNED NOT NULL DEFAULT 0,
  `children` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_people` INT UNSIGNED NOT NULL DEFAULT 0, -- Calculé : women + men + teenagers + children
  `new_people` INT UNSIGNED NOT NULL DEFAULT 0,
  `accepted_jesus` INT UNSIGNED NOT NULL DEFAULT 0,
  `offerings` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `positive_notes` TEXT NULL,
  `negative_notes` TEXT NULL,
  `improvements` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_wednesday_date` (`meeting_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 3. Table `sunday_reports` (Réunions du Dimanche / BACINTA)
-- ----------------------------------------------------------
DROP TABLE IF EXISTS `sunday_reports`;
CREATE TABLE `sunday_reports` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `meeting_date` DATE NOT NULL UNIQUE,
  `bacinta_total` INT UNSIGNED NOT NULL DEFAULT 0,
  `old_people` INT UNSIGNED NOT NULL DEFAULT 0,
  `new_people` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_people` INT UNSIGNED NOT NULL DEFAULT 0, -- Calculé : old_people + new_people
  `notes` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_sunday_date` (`meeting_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 4. Table `monthly_reports` (Synthèse mensuelle)
-- ----------------------------------------------------------
DROP TABLE IF EXISTS `monthly_reports`;
CREATE TABLE `monthly_reports` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `month` TINYINT UNSIGNED NOT NULL,
  `year` SMALLINT UNSIGNED NOT NULL,
  `general_summary` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_month_year` (`month`, `year`),
  INDEX `idx_monthly_period` (`year`, `month`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- Compte Administrateur initial (Mot de passe 'admin' hashé par password_hash())
-- ----------------------------------------------------------
INSERT INTO `users` (`name`, `email`, `password`, `role`, `is_active`) VALUES
('Administrateur', 'admin@maisondegrace.org', '$2y$10$e84W7eYj6Yv9z5.k8t.8Iu7g6K6u.J6QyX1U.1QzL.R7Z8Z6l4B7O', 'Administrateur', 1);

