'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    CREATE TABLE IF NOT EXISTS class_bookings (
      id INT PRIMARY KEY AUTO_INCREMENT,
      schedule_id INT NOT NULL,
      user_id INT NOT NULL,
      tenant_id INT NOT NULL,
      status ENUM('confirmed', 'waitlist', 'cancelled', 'attended', 'no_show') DEFAULT 'confirmed',
      waitlist_position INT,
      booked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      cancelled_at TIMESTAMP NULL,
      cancellation_reason TEXT,
      checked_in_at TIMESTAMP NULL,
      checked_in_by INT,
      FOREIGN KEY (schedule_id) REFERENCES class_schedules(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (checked_in_by) REFERENCES users(id) ON DELETE SET NULL,
      UNIQUE KEY uk_schedule_user (schedule_id, user_id),
      INDEX idx_user_id (user_id),
      INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `, callback);
};

exports.down = function(db, callback) {
  db.runSql('DROP TABLE IF EXISTS class_bookings', callback);
};
