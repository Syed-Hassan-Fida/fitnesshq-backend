'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    INSERT INTO tenants (name, subdomain, plan_type, subscription_status, is_active) 
    VALUES ('IronFit Gym', 'ironfit', 'professional', 'active', TRUE)
  `, callback);
};

exports.down = function(db, callback) {
  db.runSql("DELETE FROM tenants WHERE subdomain = 'ironfit'", callback);
};
