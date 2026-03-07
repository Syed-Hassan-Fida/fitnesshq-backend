const { pool } = require('../config/database');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

/**
 * Get message history with a specific user
 */
const getMessageHistory = asyncHandler(async (req, res) => {
    const tenantId = req.tenantId;
    const userId = req.user.id;
    const { otherUserId } = req.params;

    const [messages] = await pool.execute(
        `SELECT * FROM messages 
     WHERE tenant_id = ? 
     AND ((sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?))
     ORDER BY created_at ASC`,
        [tenantId, userId, otherUserId, otherUserId, userId]
    );

    // Mark unseen messages as read
    await pool.execute(
        `UPDATE messages SET is_read = TRUE, read_at = CURRENT_TIMESTAMP 
     WHERE tenant_id = ? AND recipient_id = ? AND sender_id = ? AND is_read = FALSE`,
        [tenantId, userId, otherUserId]
    );

    res.json({
        success: true,
        data: messages
    });
});

/**
 * Get recent conversations
 */
const getRecentConversations = asyncHandler(async (req, res) => {
    const tenantId = req.tenantId;
    const userId = req.user.id;

    const [conversations] = await pool.execute(
        `SELECT 
      u.id, u.first_name, u.last_name, u.email,
      m.content as lastMessage, m.created_at as lastMessageDate, m.is_read, m.sender_id,
      (SELECT COUNT(*) FROM messages WHERE recipient_id = ? AND sender_id = u.id AND is_read = FALSE) as unreadCount
     FROM users u
     JOIN messages m ON (m.sender_id = u.id OR m.recipient_id = u.id)
     WHERE u.tenant_id = ? AND u.id != ?
     AND m.id = (
       SELECT id FROM messages 
       WHERE (sender_id = u.id AND recipient_id = ?) OR (sender_id = ? AND recipient_id = u.id)
       ORDER BY created_at DESC LIMIT 1
     )
     ORDER BY m.created_at DESC`,
        [userId, tenantId, userId, userId, userId]
    );

    res.json({
        success: true,
        data: conversations
    });
});

/**
 * Send a message (HTTP fallback or for attachments)
 */
const sendMessage = asyncHandler(async (req, res) => {
    const tenantId = req.tenantId;
    const senderId = req.user.id;
    const { recipientId, content } = req.body;

    const [result] = await pool.execute(
        `INSERT INTO messages (tenant_id, sender_id, recipient_id, content)
     VALUES (?, ?, ?, ?)`,
        [tenantId, senderId, recipientId, content]
    );

    const newMessage = {
        id: result.insertId,
        tenant_id: tenantId,
        sender_id: senderId,
        recipient_id: recipientId,
        content,
        created_at: new Date()
    };

    res.status(201).json({
        success: true,
        data: newMessage
    });
});

module.exports = {
    getMessageHistory,
    getRecentConversations,
    sendMessage
};
