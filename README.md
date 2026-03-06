# FitManage Pro - Backend API

Multi-tenant Gym Management Platform Backend built with Node.js, Express, and MySQL.

## Features

- **Multi-Tenant Architecture**: Shared database with tenant isolation
- **JWT Authentication**: Secure token-based authentication with refresh tokens
- **Role-Based Access Control (RBAC)**: 9 user roles with granular permissions
- **RESTful API**: Clean, well-documented endpoints
- **Input Validation**: Joi schema validation
- **Security**: Helmet, CORS, Rate Limiting
- **Error Handling**: Global error middleware

## Tech Stack

- Node.js
- Express.js
- MySQL2
- JWT (jsonwebtoken)
- bcryptjs
- Joi
- Helmet
- CORS
- express-rate-limit

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up MySQL Database

```bash
# Login to MySQL
mysql -u root -p

# Create database
CREATE DATABASE fitmanage_pro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# Exit MySQL
EXIT;
```

### 3. Configure Environment Variables

Edit `.env` file with your MySQL credentials:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=fitmanage_pro
JWT_SECRET=your-super-secret-jwt-key
```

### 4. Run Database Migrations

```bash
# Run all migrations (creates all tables)
npm run migrate

# Or use the one-command setup (migrations + seed)
npm run db:setup
```

### 5. Seed Demo Data (Optional)

```bash
npm run seed
```

This creates 6 demo users with different roles.

### 6. Start Server

```bash
# Production
npm start

# Development (with auto-reload)
npm run dev
```

Server runs at `http://localhost:5000`

## Demo Login Credentials

| Email | Password | Role |
|-------|----------|------|
| admin@ironfit.com | admin123 | Organization Admin |
| manager@ironfit.com | manager123 | Manager |
| trainer@ironfit.com | trainer123 | Trainer |
| frontdesk@ironfit.com | frontdesk123 | Front Desk |
| member@ironfit.com | member123 | Member |
| premium@ironfit.com | premium123 | Premium Member |

## API Endpoints

### Authentication

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/register` | POST | Register new user |
| `/api/auth/login` | POST | Login user |
| `/api/auth/refresh-token` | POST | Refresh JWT token |
| `/api/auth/me` | GET | Get current user |

### Tenants

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/tenants` | GET | List all tenants (Super Admin) |
| `/api/tenants/current` | GET | Get current tenant |
| `/api/tenants/stats` | GET | Get tenant statistics |

### Users

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/users` | GET | List users |
| `/api/users` | POST | Create user |
| `/api/users/:id` | GET | Get user by ID |
| `/api/users/:id` | PUT | Update user |
| `/api/users/:id` | DELETE | Delete user |
| `/api/users/:id/role` | PUT | Assign role to user |

## User Roles

1. **super_admin** - Platform-wide oversight
2. **org_admin** - Full gym portal control
3. **manager** - Operational oversight
4. **trainer** - Session management
5. **front_desk** - Check-ins, registrations
6. **accountant** - Financial reports
7. **member** - Regular member access
8. **premium_member** - Enhanced features
9. **trial_member** - Limited trial access

## Project Structure

```
backend/
├── migrations/                 # Database migration files
│   ├── 20240305000001-create-tenants.js
│   ├── 20240305000002-create-roles.js
│   └── ... (26 migration files)
├── src/
│   ├── config/
│   │   ├── database.js        # MySQL connection
│   │   ├── schema.sql         # Database schema (reference)
│   │   └── seed.js            # Demo data seeder
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── tenantController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── auth.js            # JWT & RBAC
│   │   ├── errorHandler.js
│   │   └── validation.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── tenants.js
│   │   └── users.js
│   ├── utils/
│   │   └── helpers.js
│   └── server.js              # Entry point
├── database.json              # Migration configuration
├── .env
├── package.json
└── README.md
```

## Database Migrations

This project uses `db-migrate` for database migrations. All migrations are stored in the `/migrations` folder.

### Migration Commands

```bash
# Run all pending migrations
npm run migrate

# Rollback the last migration
npm run migrate:down

# Rollback all migrations
npm run migrate:reset

# Create a new migration file
npm run migrate:create -- my-migration-name

# Full database setup (migrations + seed)
npm run db:setup
```

### Migration Files

| File | Description |
|------|-------------|
| `20240305000001-create-tenants.js` | Creates tenants table |
| `20240305000002-create-roles.js` | Creates roles table |
| `20240305000003-create-users.js` | Creates users table |
| `20240305000004-create-user-roles.js` | Creates user_roles pivot table |
| `20240305000005-create-membership-plans.js` | Creates membership_plans table |
| `20240305000006-create-user-memberships.js` | Creates user_memberships table |
| `20240305000007-create-facilities.js` | Creates facilities table |
| `20240305000008-create-equipment.js` | Creates equipment table |
| `20240305000009-create-equipment-maintenance.js` | Creates equipment_maintenance table |
| `20240305000010-create-classes.js` | Creates classes table |
| `20240305000011-create-class-schedules.js` | Creates class_schedules table |
| `20240305000012-create-class-bookings.js` | Creates class_bookings table |
| `20240305000013-create-attendance.js` | Creates attendance table |
| `20240305000014-create-payments.js` | Creates payments table |
| `20240305000015-create-invoices.js` | Creates invoices table |
| `20240305000016-create-invoice-items.js` | Creates invoice_items table |
| `20240305000017-create-fitness-assessments.js` | Creates fitness_assessments table |
| `20240305000018-create-posts.js` | Creates posts table |
| `20240305000019-create-post-likes.js` | Creates post_likes table |
| `20240305000020-create-post-comments.js` | Creates post_comments table |
| `20240305000021-create-challenges.js` | Creates challenges table |
| `20240305000022-create-challenge-participants.js` | Creates challenge_participants table |
| `20240305000023-create-messages.js` | Creates messages table |
| `20240305000024-create-activity-logs.js` | Creates activity_logs table |
| `20240305000025-insert-default-roles.js` | Inserts default roles |
| `20240305000026-insert-default-tenant.js` | Inserts default tenant |

### Creating New Migrations

To create a new migration:

```bash
npm run migrate:create -- add-new-column-to-users
```

This creates a new file in `/migrations/` with a timestamp prefix. Edit the file:

```javascript
'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    ALTER TABLE users 
    ADD COLUMN new_column VARCHAR(255)
  `, callback);
};

exports.down = function(db, callback) {
  db.runSql(`
    ALTER TABLE users 
    DROP COLUMN new_column
  `, callback);
};
```

Then run the migration:

```bash
npm run migrate
```

## License

MIT
