'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    CREATE TABLE IF NOT EXISTS fitness_assessments (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      trainer_id INT,
      tenant_id INT NOT NULL,
      assessment_date DATE NOT NULL,
      weight_kg DECIMAL(5, 2),
      height_cm DECIMAL(5, 2),
      body_fat_percentage DECIMAL(5, 2),
      muscle_mass_kg DECIMAL(5, 2),
      bmi DECIMAL(5, 2),
      chest_cm DECIMAL(5, 2),
      waist_cm DECIMAL(5, 2),
      hips_cm DECIMAL(5, 2),
      arms_cm DECIMAL(5, 2),
      thighs_cm DECIMAL(5, 2),
      pushups_count INT,
      situps_count INT,
      plank_seconds INT,
      notes TEXT,
      goals TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      INDEX idx_user_id (user_id),
      INDEX idx_assessment_date (assessment_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `, callback);
};

exports.down = function(db, callback) {
  db.runSql('DROP TABLE IF EXISTS fitness_assessments', callback);
};
