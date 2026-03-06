# Database Migrations Guide

This project uses **db-migrate** for database migrations. This allows you to:

- Create all tables automatically
- Track database schema changes
- Rollback changes when needed
- Collaborate with team members on schema updates

## Table of Contents

- [Installation](#installation)
- [Configuration](#configuration)
- [Available Commands](#available-commands)
- [Running Migrations](#running-migrations)
- [Rolling Back](#rolling-back)
- [Creating New Migrations](#creating-new-migrations)
- [Migration Files](#migration-files)
- [Troubleshooting](#troubleshooting)

---

## Installation

The migration dependencies are already included in `package.json`:

```bash
npm install
```

This installs:
- `db-migrate` - The migration framework
- `db-migrate-mysql` - MySQL driver for db-migrate

---

## Configuration

Migration configuration is stored in `database.json`:

```json
{
  "dev": {
    "driver": "mysql",
    "host": {"ENV": "DB_HOST"},
    "port": {"ENV": "DB_PORT"},
    "user": {"ENV": "DB_USER"},
    "password": {"ENV": "DB_PASSWORD"},
    "database": {"ENV": "DB_NAME"},
    "multipleStatements": true
  }
}
```

The configuration reads from your `.env` file. Make sure your `.env` is properly configured:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=fitmanage_pro
```

---

## Available Commands

### Run All Migrations (Create All Tables)

```bash
npm run migrate
```

This executes all pending migrations in order, creating all database tables.

### Rollback Last Migration

```bash
npm run migrate:down
```

Reverts the most recently applied migration.

### Rollback All Migrations

```bash
npm run migrate:reset
```

**⚠️ WARNING:** This drops all tables and deletes all data!

### Create New Migration

```bash
npm run migrate:create -- my-migration-name
```

Creates a new migration file with a timestamp prefix.

### Full Database Setup

```bash
npm run db:setup
```

Runs migrations and then seeds the database with demo data.

---

## Running Migrations

### First Time Setup

1. **Create the database:**
   ```bash
   mysql -u root -p
   ```
   ```sql
   CREATE DATABASE fitmanage_pro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   EXIT;
   ```

2. **Run migrations:**
   ```bash
   npm run migrate
   ```

3. **(Optional) Seed demo data:**
   ```bash
   npm run seed
   ```

### Verify Migration Status

To check which migrations have been applied:

```bash
npx db-migrate status
```

---

## Rolling Back

### Rollback Single Migration

```bash
npm run migrate:down
```

This reverts only the last applied migration.

### Rollback Multiple Migrations

```bash
npx db-migrate down -c 3
```

This rolls back the last 3 migrations.

### Reset Everything

```bash
npm run migrate:reset
```

**⚠️ This deletes all tables and data!**

---

## Creating New Migrations

### 1. Generate Migration File

```bash
npm run migrate:create -- add-age-column-to-users
```

This creates: `migrations/20240305123456-add-age-column-to-users.js`

### 2. Edit the Migration File

```javascript
'use strict';

exports.up = function(db, callback) {
  // Code to apply the migration
  db.runSql(`
    ALTER TABLE users 
    ADD COLUMN age INT NULL AFTER date_of_birth
  `, callback);
};

exports.down = function(db, callback) {
  // Code to rollback the migration
  db.runSql(`
    ALTER TABLE users 
    DROP COLUMN age
  `, callback);
};
```

### 3. Run the Migration

```bash
npm run migrate
```

### Migration Best Practices

1. **Always provide both `up` and `down` functions**
2. **Make migrations idempotent** (safe to run multiple times)
3. **Test rollback before committing**
4. **Never modify existing migration files** - create new ones instead
5. **Use transactions** for complex migrations

### Complex Migration Example

```javascript
'use strict';

exports.up = function(db, callback) {
  db.runSql(`
    START TRANSACTION;
    
    -- Create new table
    CREATE TABLE new_table (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(100)
    );
    
    -- Migrate data
    INSERT INTO new_table (name)
    SELECT name FROM old_table;
    
    -- Drop old table
    DROP TABLE old_table;
    
    -- Rename new table
    RENAME TABLE new_table TO old_table;
    
    COMMIT;
  `, callback);
};

exports.down = function(db, callback) {
  // Reverse the changes
  db.runSql(`
    START TRANSACTION;
    
    CREATE TABLE old_table_backup (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(100)
    );
    
    INSERT INTO old_table_backup (name)
    SELECT name FROM old_table;
    
    DROP TABLE old_table;
    
    RENAME TABLE old_table_backup TO old_table;
    
    COMMIT;
  `, callback);
};
```

---

## Migration Files

All 26 migrations are in the `/migrations` folder:

| # | File | Description |
|---|------|-------------|
| 1 | `20240305000001-create-tenants.js` | Creates tenants table |
| 2 | `20240305000002-create-roles.js` | Creates roles table |
| 3 | `20240305000003-create-users.js` | Creates users table |
| 4 | `20240305000004-create-user-roles.js` | Creates user_roles pivot table |
| 5 | `20240305000005-create-membership-plans.js` | Creates membership_plans table |
| 6 | `20240305000006-create-user-memberships.js` | Creates user_memberships table |
| 7 | `20240305000007-create-facilities.js` | Creates facilities table |
| 8 | `20240305000008-create-equipment.js` | Creates equipment table |
| 9 | `20240305000009-create-equipment-maintenance.js` | Creates equipment_maintenance table |
| 10 | `20240305000010-create-classes.js` | Creates classes table |
| 11 | `20240305000011-create-class-schedules.js` | Creates class_schedules table |
| 12 | `20240305000012-create-class-bookings.js` | Creates class_bookings table |
| 13 | `20240305000013-create-attendance.js` | Creates attendance table |
| 14 | `20240305000014-create-payments.js` | Creates payments table |
| 15 | `20240305000015-create-invoices.js` | Creates invoices table |
| 16 | `20240305000016-create-invoice-items.js` | Creates invoice_items table |
| 17 | `20240305000017-create-fitness-assessments.js` | Creates fitness_assessments table |
| 18 | `20240305000018-create-posts.js` | Creates posts table |
| 19 | `20240305000019-create-post-likes.js` | Creates post_likes table |
| 20 | `20240305000020-create-post-comments.js` | Creates post_comments table |
| 21 | `20240305000021-create-challenges.js` | Creates challenges table |
| 22 | `20240305000022-create-challenge-participants.js` | Creates challenge_participants table |
| 23 | `20240305000023-create-messages.js` | Creates messages table |
| 24 | `20240305000024-create-activity-logs.js` | Creates activity_logs table |
| 25 | `20240305000025-insert-default-roles.js` | Inserts 9 default roles |
| 26 | `20240305000026-insert-default-tenant.js` | Inserts default tenant (IronFit Gym) |

---

## Troubleshooting

### Error: "Table 'fitmanage_pro.tenants' doesn't exist"

**Cause:** You ran `npm run seed` before running migrations.

**Solution:**
```bash
# Run migrations first
npm run migrate

# Then seed
npm run seed

# Or do both in one command
npm run db:setup
```

### Error: "Cannot find module 'db-migrate'"

**Cause:** Dependencies not installed.

**Solution:**
```bash
npm install
```

### Error: "Access denied for user"

**Cause:** Database credentials are incorrect.

**Solution:**
1. Check your `.env` file
2. Verify MySQL user exists:
   ```sql
   SELECT user, host FROM mysql.user;
   ```
3. Grant privileges if needed:
   ```sql
   GRANT ALL PRIVILEGES ON fitmanage_pro.* TO 'your_user'@'localhost';
   FLUSH PRIVILEGES;
   ```

### Error: "Database does not exist"

**Cause:** Database hasn't been created.

**Solution:**
```bash
mysql -u root -p
```
```sql
CREATE DATABASE fitmanage_pro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

### Migration Stuck or Failed

**Check migration status:**
```bash
npx db-migrate status
```

**Reset and start over:**
```bash
# ⚠️ WARNING: This deletes all data!
npm run migrate:reset
npm run migrate
```

### View Migration History

Migrations are tracked in the `migrations` table in your database:

```sql
SELECT * FROM migrations ORDER BY run_on DESC;
```

---

## Environment-Specific Migrations

### Development
```bash
npm run migrate
```

### Production
```bash
NODE_ENV=production npm run migrate
```

Make sure your `database.json` has a `production` section configured.

---

## Additional Resources

- [db-migrate Documentation](https://db-migrate.readthedocs.io/)
- [MySQL ALTER TABLE Syntax](https://dev.mysql.com/doc/refman/8.0/en/alter-table.html)

---

## Quick Reference Card

```bash
# Setup (one-time)
mysql -u root -p -e "CREATE DATABASE fitmanage_pro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
npm install

# Daily use
npm run migrate          # Run pending migrations
npm run migrate:down     # Rollback last migration
npm run migrate:reset    # ⚠️ Reset all migrations
npm run seed             # Seed demo data
npm run db:setup         # Migrations + seed

# Development
npm run migrate:create -- my-new-migration
npx db-migrate status    # Check migration status
```
