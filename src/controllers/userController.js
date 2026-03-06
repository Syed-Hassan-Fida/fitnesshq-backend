const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

// Get all users
const getAllUsers = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const { 
    page = 1, 
    limit = 20, 
    search = '', 
    role,
    isActive,
    sortBy = 'created_at',
    sortOrder = 'desc'
  } = req.query;

  const offset = (page - 1) * limit;

  // Build query
  let whereClause = 'WHERE u.tenant_id = ?';
  const params = [tenantId];

  if (search) {
    whereClause += ' AND (u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (role) {
    whereClause += ' AND r.name = ?';
    params.push(role);
  }

  if (isActive !== undefined) {
    whereClause += ' AND u.is_active = ?';
    params.push(isActive === 'true');
  }

  // Get users
  const [users] = await pool.execute(
    `SELECT u.*, 
      JSON_ARRAYAGG(
        JSON_OBJECT(
          'id', r.id,
          'name', r.name,
          'display_name', r.display_name
        )
      ) as roles,
      mp.name as membership_plan_name,
      um.status as membership_status,
      um.end_date as membership_end_date
     FROM users u
     LEFT JOIN user_roles ur ON u.id = ur.user_id
     LEFT JOIN roles r ON ur.role_id = r.id
     LEFT JOIN user_memberships um ON u.id = um.user_id AND um.status = 'active'
     LEFT JOIN membership_plans mp ON um.plan_id = mp.id
     ${whereClause}
     GROUP BY u.id
     ORDER BY u.${sortBy} ${sortOrder.toUpperCase()}
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit), parseInt(offset)]
  );

  // Get total count
  const [countResult] = await pool.execute(
    `SELECT COUNT(DISTINCT u.id) as total 
     FROM users u
     LEFT JOIN user_roles ur ON u.id = ur.user_id
     LEFT JOIN roles r ON ur.role_id = r.id
     ${whereClause}`,
    params
  );

  const total = countResult[0].total;

  // Format response
  const formattedUsers = users.map(user => {
    let roles = [];
    try {
      roles = JSON.parse(user.roles).filter(r => r.id !== null);
    } catch {
      roles = [];
    }

    return {
      id: user.id,
      uuid: user.uuid,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      fullName: `${user.first_name} ${user.last_name}`,
      phone: user.phone,
      dateOfBirth: user.date_of_birth,
      gender: user.gender,
      profilePicUrl: user.profile_pic_url,
      isActive: user.is_active,
      lastLoginAt: user.last_login_at,
      createdAt: user.created_at,
      roles,
      membership: user.membership_plan_name ? {
        planName: user.membership_plan_name,
        status: user.membership_status,
        endDate: user.membership_end_date
      } : null
    };
  });

  res.json({
    success: true,
    data: {
      users: formattedUsers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  });
});

// Get user by ID
const getUserById = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const { id } = req.params;

  const [users] = await pool.execute(
    `SELECT u.*, 
      JSON_ARRAYAGG(
        JSON_OBJECT(
          'id', r.id,
          'name', r.name,
          'display_name', r.display_name,
          'permissions', r.permissions
        )
      ) as roles
     FROM users u
     LEFT JOIN user_roles ur ON u.id = ur.user_id
     LEFT JOIN roles r ON ur.role_id = r.id
     WHERE u.id = ? AND u.tenant_id = ?
     GROUP BY u.id`,
    [id, tenantId]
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
    [id]
  );

  // Get recent attendance
  const [attendance] = await pool.execute(
    `SELECT * FROM attendance 
     WHERE user_id = ? AND tenant_id = ?
     ORDER BY check_in_time DESC
     LIMIT 10`,
    [id, tenantId]
  );

  // Get upcoming classes
  const [upcomingClasses] = await pool.execute(
    `SELECT cb.*, cs.start_time, cs.end_time, c.name as class_name, c.duration_minutes
     FROM class_bookings cb
     JOIN class_schedules cs ON cb.schedule_id = cs.id
     JOIN classes c ON cs.class_id = c.id
     WHERE cb.user_id = ? AND cb.tenant_id = ? AND cs.start_time > NOW()
     ORDER BY cs.start_time
     LIMIT 5`,
    [id, tenantId]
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
        fullName: `${user.first_name} ${user.last_name}`,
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
        emailVerified: user.email_verified,
        lastLoginAt: user.last_login_at,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
        roles,
        membership: memberships[0] || null,
        recentAttendance: attendance,
        upcomingClasses
      }
    }
  });
});

// Create new user
const createUser = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const {
    email, password, firstName, lastName, phone,
    dateOfBirth, gender, address, city, state, zipCode, country,
    emergencyContactName, emergencyContactPhone,
    medicalConditions, allergies, role = 'member'
  } = req.body;

  // Check if user already exists
  const [existingUsers] = await pool.execute(
    'SELECT id FROM users WHERE email = ? AND tenant_id = ?',
    [email, tenantId]
  );

  if (existingUsers.length > 0) {
    throw new AppError('User with this email already exists.', 409);
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 10);

  // Create user
  const [result] = await pool.execute(
    `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, phone,
                        date_of_birth, gender, address, city, state, zip_code, country,
                        emergency_contact_name, emergency_contact_phone,
                        medical_conditions, allergies, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [tenantId, email, passwordHash, firstName, lastName, phone,
     dateOfBirth || null, gender || null, address || null, city || null, 
     state || null, zipCode || null, country || null,
     emergencyContactName || null, emergencyContactPhone || null,
     medicalConditions || null, allergies || null, true]
  );

  const userId = result.insertId;

  // Assign role
  const [roleData] = await pool.execute(
    'SELECT id FROM roles WHERE name = ?',
    [role]
  );

  if (roleData.length > 0) {
    await pool.execute(
      'INSERT INTO user_roles (user_id, role_id, tenant_id, assigned_by) VALUES (?, ?, ?, ?)',
      [userId, roleData[0].id, tenantId, req.user.id]
    );
  }

  // Log activity
  await pool.execute(
    `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, tenantId, 'USER_CREATED', 'user', userId, `User ${email} created`]
  );

  res.status(201).json({
    success: true,
    message: 'User created successfully.',
    data: {
      user: {
        id: userId,
        email,
        firstName,
        lastName,
        phone,
        role
      }
    }
  });
});

// Update user
const updateUser = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const { id } = req.params;
  const {
    firstName, lastName, phone, dateOfBirth, gender,
    address, city, state, zipCode, country,
    emergencyContactName, emergencyContactPhone,
    medicalConditions, allergies, isActive
  } = req.body;

  // Check if user exists
  const [existingUsers] = await pool.execute(
    'SELECT id FROM users WHERE id = ? AND tenant_id = ?',
    [id, tenantId]
  );

  if (existingUsers.length === 0) {
    throw new AppError('User not found.', 404);
  }

  // Build update fields
  const updates = [];
  const values = [];

  if (firstName !== undefined) {
    updates.push('first_name = ?');
    values.push(firstName);
  }

  if (lastName !== undefined) {
    updates.push('last_name = ?');
    values.push(lastName);
  }

  if (phone !== undefined) {
    updates.push('phone = ?');
    values.push(phone);
  }

  if (dateOfBirth !== undefined) {
    updates.push('date_of_birth = ?');
    values.push(dateOfBirth);
  }

  if (gender !== undefined) {
    updates.push('gender = ?');
    values.push(gender);
  }

  if (address !== undefined) {
    updates.push('address = ?');
    values.push(address);
  }

  if (city !== undefined) {
    updates.push('city = ?');
    values.push(city);
  }

  if (state !== undefined) {
    updates.push('state = ?');
    values.push(state);
  }

  if (zipCode !== undefined) {
    updates.push('zip_code = ?');
    values.push(zipCode);
  }

  if (country !== undefined) {
    updates.push('country = ?');
    values.push(country);
  }

  if (emergencyContactName !== undefined) {
    updates.push('emergency_contact_name = ?');
    values.push(emergencyContactName);
  }

  if (emergencyContactPhone !== undefined) {
    updates.push('emergency_contact_phone = ?');
    values.push(emergencyContactPhone);
  }

  if (medicalConditions !== undefined) {
    updates.push('medical_conditions = ?');
    values.push(medicalConditions);
  }

  if (allergies !== undefined) {
    updates.push('allergies = ?');
    values.push(allergies);
  }

  if (isActive !== undefined) {
    updates.push('is_active = ?');
    values.push(isActive);
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update.', 400);
  }

  values.push(id);

  await pool.execute(
    `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
    values
  );

  // Log activity
  await pool.execute(
    `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, tenantId, 'USER_UPDATED', 'user', id, `User ${id} updated`]
  );

  res.json({
    success: true,
    message: 'User updated successfully.'
  });
});

// Delete user
const deleteUser = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const { id } = req.params;

  // Prevent self-deletion
  if (parseInt(id) === req.user.id) {
    throw new AppError('Cannot delete your own account.', 400);
  }

  // Check if user exists
  const [existingUsers] = await pool.execute(
    'SELECT id, email FROM users WHERE id = ? AND tenant_id = ?',
    [id, tenantId]
  );

  if (existingUsers.length === 0) {
    throw new AppError('User not found.', 404);
  }

  // Soft delete - set inactive
  await pool.execute(
    'UPDATE users SET is_active = FALSE WHERE id = ?',
    [id]
  );

  // Log activity
  await pool.execute(
    `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, tenantId, 'USER_DELETED', 'user', id, `User ${existingUsers[0].email} deactivated`]
  );

  res.json({
    success: true,
    message: 'User deactivated successfully.'
  });
});

// Assign role to user
const assignRole = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const { id } = req.params;
  const { roleId } = req.body;

  // Check if user exists
  const [existingUsers] = await pool.execute(
    'SELECT id FROM users WHERE id = ? AND tenant_id = ?',
    [id, tenantId]
  );

  if (existingUsers.length === 0) {
    throw new AppError('User not found.', 404);
  }

  // Check if role exists
  const [existingRoles] = await pool.execute(
    'SELECT id, name FROM roles WHERE id = ?',
    [roleId]
  );

  if (existingRoles.length === 0) {
    throw new AppError('Role not found.', 404);
  }

  // Check if role already assigned
  const [existingAssignment] = await pool.execute(
    'SELECT id FROM user_roles WHERE user_id = ? AND role_id = ? AND tenant_id = ?',
    [id, roleId, tenantId]
  );

  if (existingAssignment.length > 0) {
    throw new AppError('Role already assigned to user.', 409);
  }

  // Assign role
  await pool.execute(
    'INSERT INTO user_roles (user_id, role_id, tenant_id, assigned_by) VALUES (?, ?, ?, ?)',
    [id, roleId, tenantId, req.user.id]
  );

  // Log activity
  await pool.execute(
    `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, tenantId, 'ROLE_ASSIGNED', 'user', id, `Role ${existingRoles[0].name} assigned to user ${id}`]
  );

  res.json({
    success: true,
    message: 'Role assigned successfully.'
  });
});

// Remove role from user
const removeRole = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const { id, roleId } = req.params;

  // Check if user exists
  const [existingUsers] = await pool.execute(
    'SELECT id FROM users WHERE id = ? AND tenant_id = ?',
    [id, tenantId]
  );

  if (existingUsers.length === 0) {
    throw new AppError('User not found.', 404);
  }

  // Remove role
  await pool.execute(
    'DELETE FROM user_roles WHERE user_id = ? AND role_id = ? AND tenant_id = ?',
    [id, roleId, tenantId]
  );

  // Log activity
  await pool.execute(
    `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, tenantId, 'ROLE_REMOVED', 'user', id, `Role ${roleId} removed from user ${id}`]
  );

  res.json({
    success: true,
    message: 'Role removed successfully.'
  });
});

// Get user profile (for current user)
const getProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const tenantId = req.tenantId;

  const [users] = await pool.execute(
    `SELECT u.*, 
      JSON_ARRAYAGG(
        JSON_OBJECT(
          'id', r.id,
          'name', r.name,
          'display_name', r.display_name,
          'permissions', r.permissions
        )
      ) as roles
     FROM users u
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
        roles
      }
    }
  });
});

// Update user profile (for current user)
const updateProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const tenantId = req.tenantId;
  const {
    firstName, lastName, phone, dateOfBirth, gender,
    address, city, state, zipCode, country,
    emergencyContactName, emergencyContactPhone
  } = req.body;

  const updates = [];
  const values = [];

  if (firstName !== undefined) {
    updates.push('first_name = ?');
    values.push(firstName);
  }

  if (lastName !== undefined) {
    updates.push('last_name = ?');
    values.push(lastName);
  }

  if (phone !== undefined) {
    updates.push('phone = ?');
    values.push(phone);
  }

  if (dateOfBirth !== undefined) {
    updates.push('date_of_birth = ?');
    values.push(dateOfBirth);
  }

  if (gender !== undefined) {
    updates.push('gender = ?');
    values.push(gender);
  }

  if (address !== undefined) {
    updates.push('address = ?');
    values.push(address);
  }

  if (city !== undefined) {
    updates.push('city = ?');
    values.push(city);
  }

  if (state !== undefined) {
    updates.push('state = ?');
    values.push(state);
  }

  if (zipCode !== undefined) {
    updates.push('zip_code = ?');
    values.push(zipCode);
  }

  if (country !== undefined) {
    updates.push('country = ?');
    values.push(country);
  }

  if (emergencyContactName !== undefined) {
    updates.push('emergency_contact_name = ?');
    values.push(emergencyContactName);
  }

  if (emergencyContactPhone !== undefined) {
    updates.push('emergency_contact_phone = ?');
    values.push(emergencyContactPhone);
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update.', 400);
  }

  values.push(userId);

  await pool.execute(
    `UPDATE users SET ${updates.join(', ')} WHERE id = ? AND tenant_id = ?`,
    [...values, tenantId]
  );

  res.json({
    success: true,
    message: 'Profile updated successfully.'
  });
});

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  assignRole,
  removeRole,
  getProfile,
  updateProfile
};
