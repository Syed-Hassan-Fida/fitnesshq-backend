'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    CREATE TABLE IF NOT EXISTS equipment (
      id INT PRIMARY KEY AUTO_INCREMENT,
      tenant_id INT NOT NULL,
      facility_id INT,
      name VARCHAR(100) NOT NULL,
      description TEXT,
      equipment_type VARCHAR(50),
      manufacturer VARCHAR(100),
      model VARCHAR(100),
      serial_number VARCHAR(100),
      purchase_date DATE,
      warranty_expiry DATE,
      status ENUM('operational', 'maintenance', 'out_of_order', 'retired') DEFAULT 'operational',
      last_maintenance_date DATE,
      next_maintenance_date DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (facility_id) REFERENCES facilities(id) ON DELETE SET NULL,
      INDEX idx_tenant_id (tenant_id),
      INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `, callback);
};

exports.down = function(db, callback) {
  db.runSql('DROP TABLE IF EXISTS equipment', callback);
};
