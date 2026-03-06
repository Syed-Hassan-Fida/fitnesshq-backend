'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    CREATE TABLE IF NOT EXISTS class_schedules (
      id INT PRIMARY KEY AUTO_INCREMENT,
      class_id INT NOT NULL,
      tenant_id INT NOT NULL,
      facility_id INT,
      instructor_id INT NOT NULL,
      start_time DATETIME NOT NULL,
      end_time DATETIME NOT NULL,
      is_recurring BOOLEAN DEFAULT FALSE,
      recurrence_pattern ENUM('daily', 'weekly', 'biweekly', 'monthly'),
      recurrence_end_date DATE,
      max_capacity INT,
      status ENUM('scheduled', 'cancelled', 'completed') DEFAULT 'scheduled',
      cancellation_reason TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (facility_id) REFERENCES facilities(id) ON DELETE SET NULL,
      FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_class_id (class_id),
      INDEX idx_start_time (start_time),
      INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `, callback);
};

exports.down = function(db, callback) {
  db.runSql('DROP TABLE IF EXISTS class_schedules', callback);
};
