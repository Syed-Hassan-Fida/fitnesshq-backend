'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    INSERT INTO roles (name, display_name, description, permissions, is_system_role) VALUES
    ('super_admin', 'Super Admin', 'Platform-wide oversight, tenant management, billing', 
     '{"can_manage_tenants": true, "can_manage_all_users": true, "can_view_all_reports": true, "can_manage_settings": true, "can_manage_billing": true, "can_view_analytics": true}', TRUE),
    
    ('org_admin', 'Organization Admin', 'Full control over their gym portal', 
     '{"can_manage_users": true, "can_manage_memberships": true, "can_manage_classes": true, "can_manage_facilities": true, "can_view_reports": true, "can_manage_billing": true, "can_manage_settings": true, "can_view_analytics": true}', TRUE),
    
    ('manager', 'Manager', 'Operational oversight, staff scheduling, reports', 
     '{"can_manage_staff": true, "can_manage_classes": true, "can_view_reports": true, "can_manage_schedules": true, "can_view_analytics": true, "can_manage_members": true}', TRUE),
    
    ('trainer', 'Trainer/Coach', 'Session management, client progress tracking', 
     '{"can_view_members": true, "can_manage_sessions": true, "can_track_progress": true, "can_view_schedules": true, "can_message_members": true}', TRUE),
    
    ('front_desk', 'Front Desk Staff', 'Member check-ins, registrations, payments', 
     '{"can_check_in_members": true, "can_register_members": true, "can_process_payments": true, "can_view_member_info": true}', TRUE),
    
    ('accountant', 'Accountant', 'Financial reports, payment reconciliation', 
     '{"can_view_financial_reports": true, "can_manage_invoices": true, "can_reconcile_payments": true, "can_view_analytics": true}', TRUE),
    
    ('member', 'Member', 'Class bookings, profile management, progress tracking', 
     '{"can_book_classes": true, "can_view_profile": true, "can_track_progress": true, "can_use_community": true, "can_message_trainers": true}', TRUE),
    
    ('premium_member', 'Premium Member', 'Additional features, priority booking, exclusive content', 
     '{"can_book_classes": true, "can_priority_book": true, "can_view_profile": true, "can_track_progress": true, "can_use_community": true, "can_message_trainers": true, "can_access_exclusive": true}', TRUE),
    
    ('trial_member', 'Trial Member', 'Limited access with conversion tracking', 
     '{"can_book_classes": true, "can_view_profile": true, "can_track_progress": false, "can_use_community": false}', TRUE)
  `, callback);
};

exports.down = function(db, callback) {
  db.runSql("DELETE FROM roles WHERE name IN ('super_admin', 'org_admin', 'manager', 'trainer', 'front_desk', 'accountant', 'member', 'premium_member', 'trial_member')", callback);
};
