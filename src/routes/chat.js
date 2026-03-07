const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

router.use(authenticate);

router.get('/conversations', chatController.getRecentConversations);
router.get('/history/:otherUserId', chatController.getMessageHistory);
router.post('/send', validate('sendMessage'), chatController.sendMessage);

module.exports = router;
