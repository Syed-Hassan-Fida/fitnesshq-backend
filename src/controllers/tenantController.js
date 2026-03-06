const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

// Get all tenants (Super Admin only)
const getAllTenants = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search = '', status } = req.query;
  const offset = (page - 1) * limit;

  let whereClause = 'WHERE 1=1';
  const params = [];

  if (search) {
    whereClause += ' AND (t.name LIKE ? OR t.subdomain LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  if (status) {
    whereClause += ' AND t.subscription_status = ?';
    params.push(status);
  }

  // Get tenants
  const [tenants] = await pool.execute(
    `SELECT t.*, 
      COUNT(DISTINCT u.id) as user_count,
      COUNT(DISTINCT um.id) as active_membership_count
     FROM tenants t
     LEFT JOIN users u ON t.id = u.tenant_id AND u.is_active = TRUE
     LEFT JOIN user_memberships um ON u.id = um.user_id AND um.status = 'active'
     ${whereClause}
     GROUP BY t.id
     ORDER BY t.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit), parseInt(offset)]
  );

  // Get total count
  const [countResult] = await pool.execute(
    `SELECT COUNT(*) as total FROM tenants t ${whereClause}`,
    params
  );

  const total = countResult[0].total;

  res.json({
    success: true,
    data: {
      tenants: tenants.map(t => ({
        id: t.id,
        uuid: t.uuid,
        name: t.name,
        subdomain: t.subdomain,
        customDomain: t.custom_domain,
        logoUrl: t.logo_url,
        primaryColor: t.primary_color,
        secondaryColor: t.secondary_color,
        planType: t.plan_type,
        subscriptionStatus: t.subscription_status,
        trialEndsAt: t.trial_ends_at,
        subscriptionEndsAt: t.subscription_ends_at,
        isActive: t.is_active,
        createdAt: t.created_at,
        stats: {
          userCount: t.user_count,
          activeMembershipCount: t.active_membership_count
        }
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  });
});

// Get current tenant
const getCurrentTenant = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;

  const [tenants] = await pool.execute(
    `SELECT t.*, 
      COUNT(DISTINCT u.id) as user_count,
      COUNT(DISTINCT CASE WHEN r.name = 'member' OR r.name = 'premium_member' THEN u.id END) as member_count
     FROM tenants t
     LEFT JOIN users u ON t.id = u.tenant_id AND u.is_active = TRUE
     LEFT JOIN user_roles ur ON u.id = ur.user_id
     LEFT JOIN roles r ON ur.role_id = r.id
     WHERE t.id = ?
     GROUP BY t.id`,
    [tenantId]
  );

  if (tenants.length === 0) {
    throw new AppError('Tenant not found.', 404);
  }

  const tenant = tenants[0];

  res.json({
    success: true,
    data: {
      tenant: {
        id: tenant.id,
        uuid: tenant.uuid,
        name: tenant.name,
        subdomain: tenant.subdomain,
        customDomain: tenant.custom_domain,
        logoUrl: tenant.logo_url,
        primaryColor: tenant.primary_color,
        secondaryColor: tenant.secondary_color,
        settings: tenant.settings ? JSON.parse(tenant.settings) : {},
        planType: tenant.plan_type,
        subscriptionStatus: tenant.subscription_status,
        trialEndsAt: tenant.trial_ends_at,
        subscriptionEndsAt: tenant.subscription_ends_at,
        isActive: tenant.is_active,
        createdAt: tenant.created_at,
        stats: {
          userCount: tenant.user_count,
          memberCount: tenant.member_count
        }
      }
    }
  });
});

// Get tenant by ID (Super Admin only)
const getTenantById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const [tenants] = await pool.execute(
    `SELECT t.*, 
      COUNT(DISTINCT u.id) as user_count,
      COUNT(DISTINCT um.id) as active_membership_count
     FROM tenants t
     LEFT JOIN users u ON t.id = u.tenant_id AND u.is_active = TRUE
     LEFT JOIN user_memberships um ON u.id = um.user_id AND um.status = 'active'
     WHERE t.id = ?
     GROUP BY t.id`,
    [id]
  );

  if (tenants.length === 0) {
    throw new AppError('Tenant not found.', 404);
  }

  const tenant = tenants[0];

  res.json({
    success: true,
    data: {
      tenant: {
        id: tenant.id,
        uuid: tenant.uuid,
        name: tenant.name,
        subdomain: tenant.subdomain,
        customDomain: tenant.custom_domain,
        logoUrl: tenant.logo_url,
        primaryColor: tenant.primary_color,
        secondaryColor: tenant.secondary_color,
        settings: tenant.settings ? JSON.parse(tenant.settings) : {},
        planType: tenant.plan_type,
        subscriptionStatus: tenant.subscription_status,
        trialEndsAt: tenant.trial_ends_at,
        subscriptionEndsAt: tenant.subscription_ends_at,
        isActive: tenant.is_active,
        createdAt: tenant.created_at,
        stats: {
          userCount: tenant.user_count,
          activeMembershipCount: tenant.active_membership_count
        }
      }
    }
  });
});

// Create new tenant (Super Admin only)
const createTenant = asyncHandler(async (req, res) => {
  const {
    name, subdomain, customDomain, planType = 'starter',
    adminEmail, adminPassword, adminFirstName, adminLastName
  } = req.body;

  // Check if subdomain exists
  const [existingSubdomain] = await pool.execute(
    'SELECT id FROM tenants WHERE subdomain = ?',
    [subdomain]
  );

  if (existingSubdomain.length > 0) {
    throw new AppError('Subdomain already exists.', 409);
  }

  // Check if custom domain exists
  if (customDomain) {
    const [existingDomain] = await pool.execute(
      'SELECT id FROM tenants WHERE custom_domain = ?',
      [customDomain]
    );

    if (existingDomain.length > 0) {
      throw new AppError('Custom domain already in use.', 409);
    }
  }

  // Create tenant
  const [tenantResult] = await pool.execute(
    `INSERT INTO tenants (name, subdomain, custom_domain, plan_type, subscription_status, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [name, subdomain, customDomain || null, planType, 'active', true]
  );

  const tenantId = tenantResult.insertId;

  // Create admin user
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const [userResult] = await pool.execute(
    `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [tenantId, adminEmail, passwordHash, adminFirstName, adminLastName, true]
  );

  const userId = userResult.insertId;

  // Assign org_admin role
  const [adminRole] = await pool.execute(
    'SELECT id FROM roles WHERE name = ?',
    ['org_admin']
  );

  if (adminRole.length > 0) {
    await pool.execute(
      'INSERT INTO user_roles (user_id, role_id, tenant_id) VALUES (?, ?, ?)',
      [userId, adminRole[0].id, tenantId]
    );
  }

  // Log activity
  await pool.execute(
    `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, tenantId, 'TENANT_CREATED', 'tenant', tenantId, `Tenant ${name} created`]
  );

  res.status(201).json({
    success: true,
    message: 'Tenant created successfully.',
    data: {
      tenant: {
        id: tenantId,
        name,
        subdomain,
        customDomain,
        planType,
        admin: {
          id: userId,
          email: adminEmail,
          firstName: adminFirstName,
          lastName: adminLastName
        }
      }
    }
  });
});

// Update tenant
const updateTenant = asyncHandler(async (req, res) => {
  const tenantId = req.params.id || req.tenantId;
  const {
    name, customDomain, primaryColor, secondaryColor,
    settings, isActive, logoUrl
  } = req.body;

  // Build update fields
  const updates = [];
  const values = [];

  if (name !== undefined) {
    updates.push('name = ?');
    values.push(name);
  }

  if (customDomain !== undefined) {
    updates.push('custom_domain = ?');
    values.push(customDomain || null);
  }

  if (primaryColor !== undefined) {
    updates.push('primary_color = ?');
    values.push(primaryColor);
  }

  if (secondaryColor !== undefined) {
    updates.push('secondary_color = ?');
    values.push(secondaryColor);
  }

  if (logoUrl !== undefined) {
    updates.push('logo_url = ?');
    values.push(logoUrl);
  }

  if (settings !== undefined) {
    updates.push('settings = ?');
    values.push(JSON.stringify(settings));
  }

  if (isActive !== undefined) {
    updates.push('is_active = ?');
    values.push(isActive);
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update.', 400);
  }

  values.push(tenantId);

  await pool.execute(
    `UPDATE tenants SET ${updates.join(', ')} WHERE id = ?`,
    values
  );

  // Log activity
  await pool.execute(
    `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, tenantId, 'TENANT_UPDATED', 'tenant', tenantId, 'Tenant settings updated']
  );

  res.json({
    success: true,
    message: 'Tenant updated successfully.'
  });
});

// Delete tenant (Super Admin only)
const deleteTenant = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if tenant exists
  const [tenants] = await pool.execute(
    'SELECT id, name FROM tenants WHERE id = ?',
    [id]
  );

  if (tenants.length === 0) {
    throw new AppError('Tenant not found.', 404);
  }

  // Delete tenant (cascade will handle related data)
  await pool.execute('DELETE FROM tenants WHERE id = ?', [id]);

  // Log activity
  await pool.execute(
    `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, id, 'TENANT_DELETED', 'tenant', id, `Tenant ${tenants[0].name} deleted`]
  );

  res.json({
    success: true,
    message: 'Tenant deleted successfully.'
  });
});

// Get tenant statistics
const getTenantStats = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;

  // Member stats
  const [memberStats] = await pool.execute(
    `SELECT 
      COUNT(DISTINCT u.id) as total_users,
      COUNT(DISTINCT CASE WHEN r.name IN ('member', 'premium_member') THEN u.id END) as total_members,
      COUNT(DISTINCT CASE WHEN r.name = 'premium_member' THEN u.id END) as premium_members,
      COUNT(DISTINCT CASE WHEN r.name = 'trial_member' THEN u.id END) as trial_members,
      COUNT(DISTINCT CASE WHEN u.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN u.id END) as new_members_30d
     FROM users u
     LEFT JOIN user_roles ur ON u.id = ur.user_id
     LEFT JOIN roles r ON ur.role_id = r.id
     WHERE u.tenant_id = ? AND u.is_active = TRUE`,
    [tenantId]
  );

  // Membership stats
  const [membershipStats] = await pool.execute(
    `SELECT 
      COUNT(*) as active_memberships,
      COUNT(CASE WHEN end_date < DATE_ADD(NOW(), INTERVAL 7 DAY) THEN 1 END) as expiring_soon,
      COUNT(CASE WHEN end_date < NOW() THEN 1 END) as expired
     FROM user_memberships
     WHERE tenant_id = ? AND status = 'active'`,
    [tenantId]
  );

  // Revenue stats (last 30 days)
  const [revenueStats] = await pool.execute(
    `SELECT 
      COALESCE(SUM(amount), 0) as total_revenue_30d,
      COALESCE(SUM(CASE WHEN payment_type = 'membership' THEN amount ELSE 0 END), 0) as membership_revenue_30d,
      COUNT(*) as total_transactions_30d
     FROM payments
     WHERE tenant_id = ? AND status = 'completed' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`,
    [tenantId]
  );

  // Class stats
  const [classStats] = await pool.execute(
    `SELECT 
      COUNT(DISTINCT c.id) as total_classes,
      COUNT(DISTINCT cs.id) as scheduled_sessions_30d,
      COUNT(DISTINCT cb.id) as total_bookings_30d,
      COUNT(DISTINCT CASE WHEN cb.status = 'attended' THEN cb.id END) as attended_sessions_30d
     FROM classes c
     LEFT JOIN class_schedules cs ON c.id = cs.class_id AND cs.start_time >= DATE_SUB(NOW(), INTERVAL 30 DAY)
     LEFT JOIN class_bookings cb ON cs.id = cb.schedule_id AND cb.booked_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
     WHERE c.tenant_id = ? AND c.is_active = TRUE`,
    [tenantId]
  );

  // Attendance stats (today)
  const [attendanceStats] = await pool.execute(
    `SELECT 
      COUNT(DISTINCT user_id) as check_ins_today,
      COUNT(DISTINCT CASE WHEN check_in_method = 'qr_code' THEN user_id END) as qr_check_ins,
      COUNT(DISTINCT CASE WHEN check_in_method = 'manual' THEN user_id END) as manual_check_ins
     FROM attendance
     WHERE tenant_id = ? AND DATE(check_in_time) = CURDATE()`,
    [tenantId]
  );

  res.json({
    success: true,
    data: {
      members: memberStats[0],
      memberships: membershipStats[0],
      revenue: revenueStats[0],
      classes: classStats[0],
      attendance: attendanceStats[0]
    }
  });
});

module.exports = {
  getAllTenants,
  getCurrentTenant,
  getTenantById,
  createTenant,
  updateTenant,
  deleteTenant,
  getTenantStats
};
