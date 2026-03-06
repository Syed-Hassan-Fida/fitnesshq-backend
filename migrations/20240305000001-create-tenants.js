'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    CREATE TABLE IF NOT EXISTS tenants (
      id INT PRIMARY KEY AUTO_INCREMENT,
      uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),
      name VARCHAR(255) NOT NULL,
      subdomain VARCHAR(100) UNIQUE NOT NULL,
      custom_domain VARCHAR(255) NULL,
      logo_url TEXT,
      primary_color VARCHAR(7) DEFAULT '#ff6b35',
      secondary_color VARCHAR(7) DEFAULT '#0a0a0a',
      settings JSON,
      plan_type ENUM('starter', 'professional', 'enterprise') DEFAULT 'starter',
      subscription_status ENUM('active', 'trial', 'expired', 'cancelled') DEFAULT 'trial',
      trial_ends_at TIMESTAMP NULL,
      subscription_ends_at TIMESTAMP NULL,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_subdomain (subdomain),
      INDEX idx_custom_domain (custom_domain),
      INDEX idx_subscription_status (subscription_status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `, callback);
};

exports.down = function(db, callback) {
  db.runSql('DROP TABLE IF EXISTS tenants', callback);
};
