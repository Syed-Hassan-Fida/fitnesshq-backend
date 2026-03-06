'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    CREATE TABLE IF NOT EXISTS membership_plans (
      id INT PRIMARY KEY AUTO_INCREMENT,
      tenant_id INT NOT NULL,
      name VARCHAR(100) NOT NULL,
      description TEXT,
      price DECIMAL(10, 2) NOT NULL,
      billing_cycle ENUM('monthly', 'quarterly', 'yearly', 'one_time') DEFAULT 'monthly',
      features JSON,
      max_members INT,
      allows_class_booking BOOLEAN DEFAULT TRUE,
      allows_facility_booking BOOLEAN DEFAULT FALSE,
      allows_personal_training BOOLEAN DEFAULT FALSE,
      is_active BOOLEAN DEFAULT TRUE,
      display_order INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      INDEX idx_tenant_id (tenant_id),
      INDEX idx_active (is_active)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `, callback);
};

exports.down = function(db, callback) {
  db.runSql('DROP TABLE IF EXISTS membership_plans', callback);
};
