const { pool } = require('../config/database');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

/**
 * Book a class
 */
const bookClass = asyncHandler(async (req, res) => {
    const tenantId = req.tenantId;
    const userId = req.user.id;
    const { scheduleId } = req.body;

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
        // 1. Get schedule and capacity info
        const [schedules] = await connection.execute(
            `SELECT cs.*, c.max_capacity as classDefaultCapacity 
       FROM class_schedules cs
       JOIN classes c ON cs.class_id = c.id
       WHERE cs.id = ? AND cs.tenant_id = ?`,
            [scheduleId, tenantId]
        );

        if (schedules.length === 0) throw new AppError('Schedule not found', 404);
        const schedule = schedules[0];
        const capacity = schedule.max_capacity || schedule.classDefaultCapacity;

        // 2. Check if already booked
        const [existing] = await connection.execute(
            'SELECT id FROM class_bookings WHERE schedule_id = ? AND user_id = ? AND status != "cancelled"',
            [scheduleId, userId]
        );
        if (existing.length > 0) throw new AppError('You have already booked this class', 400);

        // 3. Check current bookings count
        const [bookingsCount] = await connection.execute(
            'SELECT COUNT(*) as count FROM class_bookings WHERE schedule_id = ? AND tenant_id = ? AND status = "confirmed"',
            [scheduleId, tenantId]
        );

        let status = 'confirmed';
        let waitlistPosition = null;

        if (bookingsCount[0].count >= capacity) {
            status = 'waitlist';
            const [waitlistCount] = await connection.execute(
                'SELECT COUNT(*) as count FROM class_bookings WHERE schedule_id = ? AND status = "waitlist"',
                [scheduleId]
            );
            waitlistPosition = waitlistCount[0].count + 1;
        }

        // 4. Create booking
        const [result] = await connection.execute(
            `INSERT INTO class_bookings (schedule_id, user_id, tenant_id, status, waitlist_position)
       VALUES (?, ?, ?, ?, ?)`,
            [scheduleId, userId, tenantId, status, waitlistPosition]
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            data: {
                id: result.insertId,
                status,
                waitlistPosition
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
 * Cancel a booking
 */
const cancelBooking = asyncHandler(async (req, res) => {
    const tenantId = req.tenantId;
    const userId = req.user.id;
    const { id } = req.params;

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
        const [booking] = await connection.execute(
            'SELECT * FROM class_bookings WHERE id = ? AND user_id = ? AND tenant_id = ?',
            [id, userId, tenantId]
        );

        if (booking.length === 0) throw new AppError('Booking not found', 404);
        if (booking[0].status === 'cancelled') throw new AppError('Booking already cancelled', 400);

        const scheduleId = booking[0].schedule_id;
        const wasConfirmed = booking[0].status === 'confirmed';

        // 1. Mark as cancelled
        await connection.execute(
            'UPDATE class_bookings SET status = "cancelled", cancelled_at = CURRENT_TIMESTAMP WHERE id = ?',
            [id]
        );

        // 2. If it was confirmed, promote someone from waitlist
        if (wasConfirmed) {
            const [nextInLine] = await connection.execute(
                'SELECT id FROM class_bookings WHERE schedule_id = ? AND status = "waitlist" ORDER BY waitlist_position ASC LIMIT 1',
                [scheduleId]
            );

            if (nextInLine.length > 0) {
                await connection.execute(
                    'UPDATE class_bookings SET status = "confirmed", waitlist_position = NULL WHERE id = ?',
                    [nextInLine[0].id]
                );

                // Shift others in waitlist
                await connection.execute(
                    'UPDATE class_bookings SET waitlist_position = waitlist_position - 1 WHERE schedule_id = ? AND status = "waitlist"',
                    [scheduleId]
                );
            }
        }

        await connection.commit();
        res.json({ success: true, message: 'Booking cancelled' });
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
});

/**
 * Get user bookings
 */
const getUserBookings = asyncHandler(async (req, res) => {
    const tenantId = req.tenantId;
    const userId = req.user.id;

    const [bookings] = await pool.execute(
        `SELECT cb.*, cs.start_time, cs.end_time, c.name as className
     FROM class_bookings cb
     JOIN class_schedules cs ON cb.schedule_id = cs.id
     JOIN classes c ON cs.class_id = c.id
     WHERE cb.user_id = ? AND cb.tenant_id = ?
     ORDER BY cs.start_time DESC`,
        [userId, tenantId]
    );

    res.json({
        success: true,
        data: bookings
    });
});

module.exports = {
    bookClass,
    cancelBooking,
    getUserBookings
};
