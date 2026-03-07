const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

/**
 * Public Tenant Registration
 * Provisions a new tenant and its first admin user
 */
const registerTenant = asyncHandler(async (req, res) => {
    const {
        name, subdomain, adminEmail, adminPassword,
        adminFirstName, adminLastName, phone
    } = req.body;

    // 1. Check if subdomain exists
    const [existingSubdomain] = await pool.execute(
        'SELECT id FROM tenants WHERE subdomain = ?',
        [subdomain]
    );

    if (existingSubdomain.length > 0) {
        throw new AppError('Subdomain already exists.', 409);
    }

    // 2. Check if admin email exists globally (optional, but safer)
    const [existingUser] = await pool.execute(
        'SELECT id FROM users WHERE email = ?',
        [adminEmail]
    );

    if (existingUser.length > 0) {
        throw new AppError('An account with this email already exists.', 409);
    }

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
        // 3. Create tenant
        const [tenantResult] = await connection.execute(
            `INSERT INTO tenants (name, subdomain, plan_type, subscription_status, is_active)
       VALUES (?, ?, ?, ?, ?)`,
            [name, subdomain, 'starter', 'trial', true]
        );

        const tenantId = tenantResult.insertId;

        // 4. Create admin user
        const passwordHash = await bcrypt.hash(adminPassword, 10);

        const [userResult] = await connection.execute(
            `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, phone, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [tenantId, adminEmail, passwordHash, adminFirstName, adminLastName, phone || null, true]
        );

        const userId = userResult.insertId;

        // 5. Assign org_admin role
        const [adminRole] = await connection.execute(
            'SELECT id FROM roles WHERE name = ?',
            ['org_admin']
        );

        if (adminRole.length > 0) {
            await connection.execute(
                'INSERT INTO user_roles (user_id, role_id, tenant_id) VALUES (?, ?, ?)',
                [userId, adminRole[0].id, tenantId]
            );
        }

        // 6. Log activity
        await connection.execute(
            `INSERT INTO activity_logs (user_id, tenant_id, action, entity_type, entity_id, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
            [userId, tenantId, 'TENANT_SELF_REGISTERED', 'tenant', tenantId, `Tenant ${name} registered via onboarding`]
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            message: 'Registration successful! You can now log in to your dashboard.',
            data: {
                tenant: { id: tenantId, name, subdomain },
                admin: { id: userId, email: adminEmail }
            }
        });
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
});

/**
 * Check subdomain availability
 */
const checkSubdomain = asyncHandler(async (req, res) => {
    const { subdomain } = req.params;

    const [existing] = await pool.execute(
        'SELECT id FROM tenants WHERE subdomain = ?',
        [subdomain]
    );

    res.json({
        success: true,
        available: existing.length === 0
    });
});

module.exports = {
    registerTenant,
    checkSubdomain
};
