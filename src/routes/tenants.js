const express = require('express');
const router = express.Router();
const tenantController = require('../controllers/tenantController');
const { authenticate, authorize, superAdminOnly } = require('../middleware/auth');
const { validate, validateParams } = require('../middleware/validation');

// All routes require authentication
router.use(authenticate);

// Current tenant routes (any authenticated user)
router.get('/current', tenantController.getCurrentTenant);
router.get('/stats', tenantController.getTenantStats);

// Super Admin only routes
router.get('/', superAdminOnly, tenantController.getAllTenants);
router.post('/', superAdminOnly, validate('createTenant'), tenantController.createTenant);
router.get('/:id', superAdminOnly, validateParams, tenantController.getTenantById);
router.put('/:id', superAdminOnly, validateParams, tenantController.updateTenant);
router.delete('/:id', superAdminOnly, validateParams, tenantController.deleteTenant);

module.exports = router;
