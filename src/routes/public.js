const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');
const { validate } = require('../middleware/validation');

// Public tenant registration
router.post('/register-tenant', validate('registerTenant'), publicController.registerTenant);

// Check subdomain availability
router.get('/check-subdomain/:subdomain', publicController.checkSubdomain);

module.exports = router;
