-- Data Map Platform MySQL schema
-- Generated from Alembic revision 0001_initial_schema.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(64) NOT NULL,
  `display_name` VARCHAR(128) NOT NULL,
  `role` VARCHAR(32) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `data_source_connections` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(128) NOT NULL,
  `platform` VARCHAR(32) NOT NULL,
  `host` VARCHAR(255) NOT NULL,
  `port` INT NOT NULL,
  `username` VARCHAR(128) NOT NULL,
  `encrypted_password` TEXT NOT NULL,
  `database_pattern` VARCHAR(255) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `data_tables` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `platform` VARCHAR(32) NOT NULL,
  `database_name` VARCHAR(128) NOT NULL,
  `table_name` VARCHAR(128) NOT NULL,
  `table_comment` TEXT NOT NULL,
  `business_definition` TEXT NOT NULL,
  `owner_id` INT NULL,
  `storage_lifecycle_days` INT NULL,
  `hot_days` INT NULL,
  `cold_days` INT NULL,
  `external_updated_at` DATETIME NULL,
  `synced_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_data_table_identity` (`platform`, `database_name`, `table_name`),
  KEY `ix_data_tables_owner_id` (`owner_id`),
  CONSTRAINT `fk_data_tables_owner_id_users` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `data_fields` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `table_id` INT NOT NULL,
  `field_name` VARCHAR(128) NOT NULL,
  `field_type` VARCHAR(128) NOT NULL,
  `nullable` TINYINT(1) NOT NULL,
  `comment` TEXT NOT NULL,
  `business_definition` TEXT NOT NULL,
  `ordinal_position` INT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_data_field_name` (`table_id`, `field_name`),
  CONSTRAINT `fk_data_fields_table_id_data_tables` FOREIGN KEY (`table_id`) REFERENCES `data_tables` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `table_requests` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `platform` VARCHAR(32) NOT NULL,
  `database_name` VARCHAR(128) NOT NULL,
  `table_name` VARCHAR(128) NOT NULL,
  `table_comment` TEXT NOT NULL,
  `applicant_id` INT NOT NULL,
  `approver_id` INT NULL,
  `status` VARCHAR(32) NOT NULL,
  `execution_status` VARCHAR(32) NOT NULL,
  `approval_comment` TEXT NOT NULL,
  `generated_ddl` TEXT NOT NULL,
  `last_error` TEXT NOT NULL,
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_table_requests_applicant_id` (`applicant_id`),
  KEY `ix_table_requests_approver_id` (`approver_id`),
  CONSTRAINT `fk_table_requests_applicant_id_users` FOREIGN KEY (`applicant_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_table_requests_approver_id_users` FOREIGN KEY (`approver_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `table_request_fields` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `request_id` INT NOT NULL,
  `field_name` VARCHAR(128) NOT NULL,
  `field_type` VARCHAR(128) NOT NULL,
  `nullable` TINYINT(1) NOT NULL,
  `comment` TEXT NOT NULL,
  `business_definition` TEXT NOT NULL,
  `ordinal_position` INT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_table_request_fields_request_id` (`request_id`),
  CONSTRAINT `fk_table_request_fields_request_id_table_requests` FOREIGN KEY (`request_id`) REFERENCES `table_requests` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `background_jobs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `job_type` VARCHAR(64) NOT NULL,
  `payload` TEXT NOT NULL,
  `status` VARCHAR(32) NOT NULL,
  `attempts` INT NOT NULL,
  `max_attempts` INT NOT NULL,
  `locked_by` VARCHAR(128) NULL,
  `next_run_at` DATETIME NOT NULL,
  `last_error` TEXT NULL,
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_background_jobs_claim` (`status`, `next_run_at`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `table_lineage` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `upstream_table_id` INT NOT NULL,
  `downstream_table_id` INT NOT NULL,
  `source` VARCHAR(32) NOT NULL,
  `maintainer_id` INT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_table_lineage_edge` (`upstream_table_id`, `downstream_table_id`),
  KEY `ix_table_lineage_downstream_table_id` (`downstream_table_id`),
  KEY `ix_table_lineage_maintainer_id` (`maintainer_id`),
  CONSTRAINT `fk_table_lineage_upstream_table_id_data_tables` FOREIGN KEY (`upstream_table_id`) REFERENCES `data_tables` (`id`),
  CONSTRAINT `fk_table_lineage_downstream_table_id_data_tables` FOREIGN KEY (`downstream_table_id`) REFERENCES `data_tables` (`id`),
  CONSTRAINT `fk_table_lineage_maintainer_id_users` FOREIGN KEY (`maintainer_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `actor_id` INT NULL,
  `action` VARCHAR(128) NOT NULL,
  `target_type` VARCHAR(64) NOT NULL,
  `target_id` VARCHAR(64) NOT NULL,
  `detail` TEXT NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_audit_logs_actor_id` (`actor_id`),
  KEY `ix_audit_logs_target` (`target_type`, `target_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

