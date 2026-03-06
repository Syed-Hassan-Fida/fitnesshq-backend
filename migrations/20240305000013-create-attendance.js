'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    CREATE TABLE IF NOT EXISTS attendance (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      tenant_id INT NOT NULL,
      check_in_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      check_in_method ENUM('qr_code', 'biometric', 'manual', 'app') DEFAULT 'manual',
      checked_in_by INT,
      check_out_time TIMESTAMP NULL,
      facility_id INT,
      notes TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (checked_in_by) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (facility_id) REFERENCES facilities(id) ON DELETE SET NULL,
      INDEX idx_user_id (user_id),
      INDEX idx_check_in_time (check_in_time)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `, callback);
};

exports.down = function(db, callback) {
  db.runSql('DROP TABLE IF EXISTS attendance', callback);
};
