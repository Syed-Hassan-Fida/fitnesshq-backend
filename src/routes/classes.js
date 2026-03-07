const express = require('express');
const router = express.Router();
const classController = require('../controllers/classController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

router.use(authenticate);

// Classes
router.get('/', classController.getAllClasses);
router.post('/', authorize('org_admin', 'manager'), validate('createClass'), classController.createClass);

// Schedules
router.get('/schedules', classController.getClassSchedules);
router.post('/schedules', authorize('org_admin', 'manager'), validate('createClassSchedule'), classController.createSchedule);

module.exports = router;
