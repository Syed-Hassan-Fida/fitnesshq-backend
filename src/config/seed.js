/**
 * FitManage Pro - Database Seeder
 * Creates demo data for testing
 */

const bcrypt = require('bcryptjs');
const { pool } = require('./database');

const SALT_ROUNDS = 10;

// Demo users data
const demoUsers = [
  {
    email: 'admin@ironfit.com',
    password: 'admin123',
    first_name: 'Michael',
    last_name: 'Johnson',
    phone: '+1-555-0101',
    role: 'org_admin',
    is_active: true
  },
  {
    email: 'manager@ironfit.com',
    password: 'manager123',
    first_name: 'Sarah',
    last_name: 'Williams',
    phone: '+1-555-0102',
    role: 'manager',
    is_active: true
  },
  {
    email: 'trainer@ironfit.com',
    password: 'trainer123',
    first_name: 'David',
    last_name: 'Chen',
    phone: '+1-555-0103',
    role: 'trainer',
    is_active: true
  },
  {
    email: 'frontdesk@ironfit.com',
    password: 'frontdesk123',
    first_name: 'Emily',
    last_name: 'Rodriguez',
    phone: '+1-555-0104',
    role: 'front_desk',
    is_active: true
  },
  {
    email: 'member@ironfit.com',
    password: 'member123',
    first_name: 'James',
    last_name: 'Anderson',
    phone: '+1-555-0105',
    role: 'member',
    is_active: true
  },
  {
    email: 'premium@ironfit.com',
    password: 'premium123',
    first_name: 'Lisa',
    last_name: 'Thompson',
    phone: '+1-555-0106',
    role: 'premium_member',
    is_active: true
  }
];

// Membership plans
const membershipPlans = [
  {
    name: 'Basic',
    description: 'Access to gym floor and basic equipment',
    price: 29.99,
    billing_cycle: 'monthly',
    features: JSON.stringify({
      gym_access: true,
      group_classes: false,
      personal_training: false,
      sauna: false
    }),
    allows_class_booking: false,
    is_active: true
  },
  {
    name: 'Standard',
    description: 'Full gym access plus group classes',
    price: 49.99,
    billing_cycle: 'monthly',
    features: JSON.stringify({
      gym_access: true,
      group_classes: true,
      personal_training: false,
      sauna: true
    }),
    allows_class_booking: true,
    is_active: true
  },
  {
    name: 'Premium',
    description: 'All-inclusive with personal training sessions',
    price: 99.99,
    billing_cycle: 'monthly',
    features: JSON.stringify({
      gym_access: true,
      group_classes: true,
      personal_training: true,
      sauna: true,
      priority_booking: true
    }),
    allows_class_booking: true,
    is_active: true
  }
];

// Fitness classes
const fitnessClasses = [
  {
    name: 'HIIT Blast',
    description: 'High-intensity interval training for maximum calorie burn',
    category: 'cardio',
    difficulty_level: 'advanced',
    duration_minutes: 45,
    max_capacity: 20,
    is_active: true
  },
  {
    name: 'Yoga Flow',
    description: 'Vinyasa yoga for flexibility and mindfulness',
    category: 'mind_body',
    difficulty_level: 'all_levels',
    duration_minutes: 60,
    max_capacity: 25,
    is_active: true
  },
  {
    name: 'Power Lifting',
    description: 'Strength training focused on compound movements',
    category: 'strength',
    difficulty_level: 'intermediate',
    duration_minutes: 75,
    max_capacity: 15,
    is_active: true
  },
  {
    name: 'Spin Cycle',
    description: 'Indoor cycling with music and motivation',
    category: 'cardio',
    difficulty_level: 'intermediate',
    duration_minutes: 45,
    max_capacity: 30,
    is_active: true
  },
  {
    name: 'Pilates Core',
    description: 'Core strengthening and body conditioning',
    category: 'mind_body',
    difficulty_level: 'beginner',
    duration_minutes: 50,
    max_capacity: 20,
    is_active: true
  }
];

// Facilities
const facilities = [
  {
    name: 'Main Gym Floor',
    description: 'Full range of cardio and strength equipment',
    facility_type: 'gym_floor',
    max_capacity: 100,
    is_active: true
  },
  {
    name: 'Studio A',
    description: 'Multi-purpose studio for group classes',
    facility_type: 'studio',
    max_capacity: 30,
    is_active: true
  },
  {
    name: 'Studio B',
    description: 'Yoga and pilates dedicated space',
    facility_type: 'studio',
    max_capacity: 25,
    is_active: true
  },
  {
    name: 'Spin Room',
    description: 'Dedicated cycling studio with premium bikes',
    facility_type: 'studio',
    max_capacity: 30,
    is_active: true
  }
];

async function checkTablesExist(connection) {
  const [tables] = await connection.execute(`
    SELECT TABLE_NAME 
    FROM information_schema.TABLES 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME IN ('tenants', 'roles', 'users', 'user_roles', 'membership_plans')
  `);
  return tables.length >= 5;
}

async function seed() {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();
    console.log('🌱 Starting database seed...\n');

    // Check if tables exist
    const tablesExist = await checkTablesExist(connection);
    if (!tablesExist) {
      console.error('❌ Database tables not found!');
      console.error('\nPlease run migrations first:');
      console.error('  npm run migrate');
      console.error('\nOr use the setup command:');
      console.error('  npm run db:setup\n');
      process.exit(1);
    }

    // Get tenant ID
    const [tenants] = await connection.execute('SELECT id FROM tenants WHERE subdomain = ?', ['ironfit']);
    const tenantId = tenants[0]?.id;

    if (!tenantId) {
      throw new Error('Tenant not found. Please run migrations first: npm run migrate');
    }

    console.log(`✓ Found tenant: IronFit Gym (ID: ${tenantId})`);

    // Get role IDs
    const [roles] = await connection.execute('SELECT id, name FROM roles');
    const roleMap = {};
    roles.forEach(role => {
      roleMap[role.name] = role.id;
    });

    console.log(`✓ Loaded ${roles.length} roles`);

    // Create users
    console.log('\n👤 Creating demo users...');
    for (const userData of demoUsers) {
      const passwordHash = await bcrypt.hash(userData.password, SALT_ROUNDS);
      
      // Check if user exists
      const [existing] = await connection.execute(
        'SELECT id FROM users WHERE email = ? AND tenant_id = ?',
        [userData.email, tenantId]
      );

      if (existing.length > 0) {
        console.log(`  ⚠ User ${userData.email} already exists, skipping...`);
        continue;
      }

      // Insert user
      const [userResult] = await connection.execute(
        `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, phone, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [tenantId, userData.email, passwordHash, userData.first_name, userData.last_name, userData.phone, userData.is_active]
      );

      const userId = userResult.insertId;

      // Assign role
      const roleId = roleMap[userData.role];
      if (roleId) {
        await connection.execute(
          'INSERT INTO user_roles (user_id, role_id, tenant_id) VALUES (?, ?, ?)',
          [userId, roleId, tenantId]
        );
      }

      console.log(`  ✓ Created ${userData.role}: ${userData.email} / ${userData.password}`);
    }

    // Create membership plans
    console.log('\n💳 Creating membership plans...');
    for (const plan of membershipPlans) {
      const [existing] = await connection.execute(
        'SELECT id FROM membership_plans WHERE name = ? AND tenant_id = ?',
        [plan.name, tenantId]
      );

      if (existing.length > 0) {
        console.log(`  ⚠ Plan ${plan.name} already exists, skipping...`);
        continue;
      }

      await connection.execute(
        `INSERT INTO membership_plans (tenant_id, name, description, price, billing_cycle, features, allows_class_booking, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [tenantId, plan.name, plan.description, plan.price, plan.billing_cycle, plan.features, plan.allows_class_booking, plan.is_active]
      );

      console.log(`  ✓ Created plan: ${plan.name} ($${plan.price}/${plan.billing_cycle})`);
    }

    // Create facilities
    console.log('\n🏢 Creating facilities...');
    for (const facility of facilities) {
      const [existing] = await connection.execute(
        'SELECT id FROM facilities WHERE name = ? AND tenant_id = ?',
        [facility.name, tenantId]
      );

      if (existing.length > 0) {
        console.log(`  ⚠ Facility ${facility.name} already exists, skipping...`);
        continue;
      }

      await connection.execute(
        `INSERT INTO facilities (tenant_id, name, description, facility_type, max_capacity, is_active)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [tenantId, facility.name, facility.description, facility.facility_type, facility.max_capacity, facility.is_active]
      );

      console.log(`  ✓ Created facility: ${facility.name}`);
    }

    // Create fitness classes
    console.log('\n💪 Creating fitness classes...');
    for (const fitnessClass of fitnessClasses) {
      const [existing] = await connection.execute(
        'SELECT id FROM classes WHERE name = ? AND tenant_id = ?',
        [fitnessClass.name, tenantId]
      );

      if (existing.length > 0) {
        console.log(`  ⚠ Class ${fitnessClass.name} already exists, skipping...`);
        continue;
      }

      await connection.execute(
        `INSERT INTO classes (tenant_id, name, description, category, difficulty_level, duration_minutes, max_capacity, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [tenantId, fitnessClass.name, fitnessClass.description, fitnessClass.category, fitnessClass.difficulty_level, 
         fitnessClass.duration_minutes, fitnessClass.max_capacity, fitnessClass.is_active]
      );

      console.log(`  ✓ Created class: ${fitnessClass.name}`);
    }

    // Assign memberships to demo members
    console.log('\n📝 Assigning memberships...');
    const [plans] = await connection.execute('SELECT id FROM membership_plans WHERE tenant_id = ?', [tenantId]);
    const [memberUsers] = await connection.execute(
      `SELECT u.id FROM users u
       JOIN user_roles ur ON u.id = ur.user_id
       JOIN roles r ON ur.role_id = r.id
       WHERE u.tenant_id = ? AND r.name IN ('member', 'premium_member')`,
      [tenantId]
    );

    for (let i = 0; i < memberUsers.length; i++) {
      const userId = memberUsers[i].id;
      const planId = plans[i % plans.length].id;
      
      const startDate = new Date();
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + 1);

      const [existing] = await connection.execute(
        'SELECT id FROM user_memberships WHERE user_id = ? AND status = ?',
        [userId, 'active']
      );

      if (existing.length > 0) {
        continue;
      }

      await connection.execute(
        `INSERT INTO user_memberships (user_id, plan_id, tenant_id, start_date, end_date, status, auto_renew)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, planId, tenantId, startDate, endDate, 'active', true]
      );

      console.log(`  ✓ Assigned membership to user ID: ${userId}`);
    }

    await connection.commit();
    console.log('\n✅ Database seed completed successfully!');
    console.log('\n📋 Demo Login Credentials:');
    console.log('─────────────────────────────────────────────────');
    demoUsers.forEach(user => {
      console.log(`${user.role.padEnd(18)} | ${user.email.padEnd(25)} | ${user.password}`);
    });
    console.log('─────────────────────────────────────────────────\n');

  } catch (error) {
    await connection.rollback();
    console.error('❌ Seed failed:', error.message);
    process.exit(1);
  } finally {
    connection.release();
    await pool.end();
  }
}

// Run seed if called directly
if (require.main === module) {
  seed().catch(console.error);
}

module.exports = { seed };
