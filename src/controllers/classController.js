const { pool } = require('../config/database');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

/**
 * Get all classes for a tenant
 */
const getAllClasses = asyncHandler(async (req, res) => {
    const tenantId = req.tenantId;

    const [classes] = await pool.execute(
        'SELECT * FROM classes WHERE tenant_id = ? AND is_active = TRUE ORDER BY name',
        [tenantId]
    );

    res.json({
        success: true,
        data: classes
    });
});

/**
 * Create a new class
 */
const createClass = asyncHandler(async (req, res) => {
    const tenantId = req.tenantId;
    const { name, description, category, difficultyLevel, durationMinutes, maxCapacity, requiresMembershipLevel } = req.body;

    const [result] = await pool.execute(
        `INSERT INTO classes (tenant_id, name, description, category, difficulty_level, duration_minutes, max_capacity, requires_membership_level)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [tenantId, name, description, category, difficultyLevel, durationMinutes, maxCapacity, requiresMembershipLevel]
    );

    res.status(201).json({
        success: true,
        data: { id: result.insertId, ...req.body }
    });
});

/**
 * Get class schedules
 */
const getClassSchedules = asyncHandler(async (req, res) => {
    const tenantId = req.tenantId;
    const { startDate, endDate } = req.query;

    let query = `
    SELECT cs.*, c.name as className, c.duration_minutes, u.first_name as instructorFirstName, u.last_name as instructorLastName
    FROM class_schedules cs
    JOIN classes c ON cs.class_id = c.id
    JOIN users u ON cs.instructor_id = u.id
    WHERE cs.tenant_id = ?
  `;
    const params = [tenantId];

    if (startDate && endDate) {
        query += ' AND cs.start_time BETWEEN ? AND ?';
        params.push(startDate, endDate);
    }

    const [schedules] = await pool.execute(query, params);

    res.json({
        success: true,
        data: schedules
    });
});

/**
 * Create a class schedule
 */
const createSchedule = asyncHandler(async (req, res) => {
    const tenantId = req.tenantId;
    const { classId, instructorId, startTime, endTime, maxCapacity } = req.body;

    // Verify class and instructor belong to tenant
    const [classExists] = await pool.execute('SELECT id FROM classes WHERE id = ? AND tenant_id = ?', [classId, tenantId]);
    if (classExists.length === 0) throw new AppError('Class not found', 404);

    const [instructorExists] = await pool.execute('SELECT id FROM users WHERE id = ? AND tenant_id = ?', [instructorId, tenantId]);
    if (instructorExists.length === 0) throw new AppError('Instructor not found', 404);

    const [result] = await pool.execute(
        `INSERT INTO class_schedules (tenant_id, class_id, instructor_id, start_time, end_time, max_capacity)
     VALUES (?, ?, ?, ?, ?, ?)`,
        [tenantId, classId, instructorId, startTime, endTime, maxCapacity || null]
    );

    res.status(201).json({
        success: true,
        data: { id: result.insertId, ...req.body }
    });
});

module.exports = {
    getAllClasses,
    createClass,
    getClassSchedules,
    createSchedule
};
