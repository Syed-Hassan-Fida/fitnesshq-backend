'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    CREATE TABLE IF NOT EXISTS equipment_maintenance (
      id INT PRIMARY KEY AUTO_INCREMENT,
      equipment_id INT NOT NULL,
      tenant_id INT NOT NULL,
      maintenance_type ENUM('routine', 'repair', 'inspection', 'replacement') DEFAULT 'routine',
      description TEXT,
      performed_by INT,
      maintenance_date DATE NOT NULL,
      cost DECIMAL(10, 2),
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_equipment_id (equipment_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `, callback);
};

exports.down = function(db, callback) {
  db.runSql('DROP TABLE IF EXISTS equipment_maintenance', callback);
};
