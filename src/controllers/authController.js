const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const { generateTokens } = require('../middleware/auth');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

// Register new user
const register = asyncHandler(async (req, res) => {
  const { 
    email, password, firstName, lastName, phone, 
    dateOfBirth, gender, tenantId 
  } = req.body;

  // Use request tenant or default
  const userTenantId = tenantId || req.tenantId || 1;

  // Check if user already exists
  const [existingUsers] = await pool.execute(
    'SELECT id FROM users WHERE email = ? AND tenant_id = ?',
    [email, userTenantId]
  );

  if (existingUsers.length > 0) {
    throw new AppError('User with this email already exists.', 409);
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 10);

  // Create user
  const [result] = await pool.execute(
    `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, phone, 
                        date_of_birth, gender, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [userTenantId, email, passwordHash, firstName, lastName, phone, 
     dateOfBirth || null, gender || null, true]
  );

  const userId = result.insertId;

  // Assign default member role
  const [memberRole] = await pool.execute(
    'SELECT id FROM roles WHERE name = ?',
    ['member']
  );

  if (memberRole.length > 0) {
    await pool.execute(
      'INSERT INTO user_roles (user_id, role_id, tenant_id) VALUES (?, ?, ?)',
      [userId, memberRole[0].id, userTenantId]
    );
  }

  // Generate tokens
  const tokens = generateTokens(userId, userTenantId);

  // Log activity
  await pool.execute(
    `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, userTenantId, 'USER_REGISTERED', 'user', userId, 'New user registered']
  );

  res.status(201).json({
    success: true,
    message: 'User registered successfully.',
    data: {
      user: {
        id: userId,
        email,
        firstName,
        lastName,
        phone
      },
      tokens
    }
  });
});

// Login user
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user with roles
  const [users] = await pool.execute(
    `SELECT u.*, t.subdomain as tenant_subdomain, t.name as tenant_name,
      JSON_ARRAYAGG(
        JSON_OBJECT(
          'id', r.id,
          'name', r.name,
          'display_name', r.display_name,
          'permissions', r.permissions
        )
      ) as roles
     FROM users u
     JOIN tenants t ON u.tenant_id = t.id
     LEFT JOIN user_roles ur ON u.id = ur.user_id
     LEFT JOIN roles r ON ur.role_id = r.id
     WHERE u.email = ? AND u.is_active = TRUE
     GROUP BY u.id`,
    [email]
  );

  if (users.length === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const user = users[0];

  // Verify password
  const isPasswordValid = await bcrypt.compare(password, user.password_hash);

  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  // Update last login
  await pool.execute(
    'UPDATE users SET last_login_at = NOW() WHERE id = ?',
    [user.id]
  );

  // Parse roles
  let roles = [];
  try {
    roles = JSON.parse(user.roles).filter(r => r.id !== null);
  } catch {
    roles = [];
  }

  // Generate tokens
  const tokens = generateTokens(user.id, user.tenant_id);

  // Log activity
  await pool.execute(
    `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [user.id, user.tenant_id, 'USER_LOGIN', 'user', user.id, 'User logged in', req.ip]
  );

  res.json({
    success: true,
    message: 'Login successful.',
    data: {
      user: {
        id: user.id,
        uuid: user.uuid,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone,
        profilePicUrl: user.profile_pic_url,
        tenant: {
          id: user.tenant_id,
          name: user.tenant_name,
          subdomain: user.tenant_subdomain
        },
        roles
      },
      tokens
    }
  });
});

// Refresh token
const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken: token } = req.body;

  if (!token) {
    throw new AppError('Refresh token is required.', 400);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);

    if (decoded.type !== 'refresh') {
      throw new AppError('Invalid token type.', 401);
    }

    // Verify user still exists and is active
    const [users] = await pool.execute(
      'SELECT id, tenant_id, is_active FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (users.length === 0 || !users[0].is_active) {
      throw new AppError('User not found or inactive.', 401);
    }

    // Generate new tokens
    const tokens = generateTokens(decoded.userId, decoded.tenantId);

    res.json({
      success: true,
      message: 'Token refreshed successfully.',
      data: { tokens }
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new AppError('Refresh token expired. Please login again.', 401);
    }
    throw new AppError('Invalid refresh token.', 401);
  }
});

// Get current user
const getMe = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const tenantId = req.user.tenant_id;

  const [users] = await pool.execute(
    `SELECT u.*, t.subdomain as tenant_subdomain, t.name as tenant_name,
      t.primary_color, t.secondary_color, t.logo_url as tenant_logo,
      JSON_ARRAYAGG(
        JSON_OBJECT(
          'id', r.id,
          'name', r.name,
          'display_name', r.display_name,
          'permissions', r.permissions
        )
      ) as roles
     FROM users u
     JOIN tenants t ON u.tenant_id = t.id
     LEFT JOIN user_roles ur ON u.id = ur.user_id
     LEFT JOIN roles r ON ur.role_id = r.id
     WHERE u.id = ? AND u.tenant_id = ?
     GROUP BY u.id`,
    [userId, tenantId]
  );

  if (users.length === 0) {
    throw new AppError('User not found.', 404);
  }

  const user = users[0];

  // Parse roles
  let roles = [];
  try {
    roles = JSON.parse(user.roles).filter(r => r.id !== null);
  } catch {
    roles = [];
  }

  // Get active membership
  const [memberships] = await pool.execute(
    `SELECT um.*, mp.name as plan_name, mp.features
     FROM user_memberships um
     JOIN membership_plans mp ON um.plan_id = mp.id
     WHERE um.user_id = ? AND um.status = 'active'
     ORDER BY um.created_at DESC
     LIMIT 1`,
    [userId]
  );

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        uuid: user.uuid,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone,
        dateOfBirth: user.date_of_birth,
        gender: user.gender,
        profilePicUrl: user.profile_pic_url,
        address: user.address,
        city: user.city,
        state: user.state,
        zipCode: user.zip_code,
        country: user.country,
        emergencyContactName: user.emergency_contact_name,
        emergencyContactPhone: user.emergency_contact_phone,
        medicalConditions: user.medical_conditions,
        allergies: user.allergies,
        isActive: user.is_active,
        lastLoginAt: user.last_login_at,
        createdAt: user.created_at,
        tenant: {
          id: user.tenant_id,
          name: user.tenant_name,
          subdomain: user.tenant_subdomain,
          primaryColor: user.primary_color,
          secondaryColor: user.secondary_color,
          logoUrl: user.tenant_logo
        },
        roles,
        membership: memberships[0] || null
      }
    }
  });
});

// Change password
const changePassword = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { currentPassword, newPassword } = req.body;

  // Get user
  const [users] = await pool.execute(
    'SELECT password_hash FROM users WHERE id = ?',
    [userId]
  );

  if (users.length === 0) {
    throw new AppError('User not found.', 404);
  }

  // Verify current password
  const isValid = await bcrypt.compare(currentPassword, users[0].password_hash);

  if (!isValid) {
    throw new AppError('Current password is incorrect.', 400);
  }

  // Hash new password
  const newPasswordHash = await bcrypt.hash(newPassword, 10);

  // Update password
  await pool.execute(
    'UPDATE users SET password_hash = ? WHERE id = ?',
    [newPasswordHash, userId]
  );

  // Log activity
  await pool.execute(
    `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, req.tenantId, 'PASSWORD_CHANGED', 'user', userId, 'User changed password']
  );

  res.json({
    success: true,
    message: 'Password changed successfully.'
  });
});

// Logout (invalidate token - client-side only in JWT, but we can log the activity)
const logout = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const tenantId = req.tenantId;

  // Log activity
  await pool.execute(
    `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [userId, tenantId, 'USER_LOGOUT', 'user', userId, 'User logged out', req.ip]
  );

  res.json({
    success: true,
    message: 'Logout successful.'
  });
});

module.exports = {
  register,
  login,
  refreshToken,
  getMe,
  changePassword,
  logout
};
