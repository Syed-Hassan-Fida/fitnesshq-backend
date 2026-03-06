'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    CREATE TABLE IF NOT EXISTS challenge_participants (
      id INT PRIMARY KEY AUTO_INCREMENT,
      challenge_id INT NOT NULL,
      user_id INT NOT NULL,
      current_value INT DEFAULT 0,
      progress_percentage DECIMAL(5, 2) DEFAULT 0,
      is_completed BOOLEAN DEFAULT FALSE,
      completed_at TIMESTAMP NULL,
      rank_position INT,
      joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uk_challenge_user (challenge_id, user_id),
      FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_challenge_id (challenge_id),
      INDEX idx_rank (rank_position)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `, callback);
};

exports.down = function(db, callback) {
  db.runSql('DROP TABLE IF EXISTS challenge_participants', callback);
};
