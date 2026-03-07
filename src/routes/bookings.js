const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middleware/auth');
const { validate, validateParams } = require('../middleware/validation');

router.use(authenticate);

router.get('/my-bookings', bookingController.getUserBookings);
router.post('/', validate('bookClass'), bookingController.bookClass);
router.delete('/:id', validateParams, bookingController.cancelBooking);

module.exports = router;
