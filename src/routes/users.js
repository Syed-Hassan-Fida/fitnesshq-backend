const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, validateQuery, validateParams } = require('../middleware/validation');

// All routes require authentication
router.use(authenticate);

// Profile routes (current user)
router.get('/profile', userController.getProfile);
router.put('/profile', userController.updateProfile);

// User management routes
router.get('/', authorize('org_admin', 'manager', 'super_admin'), validateQuery, userController.getAllUsers);
router.post('/', authorize('org_admin', 'manager', 'super_admin'), validate('createUser'), userController.createUser);

// Single user routes
router.get('/:id', validateParams, userController.getUserById);
router.put('/:id', validateParams, authorize('org_admin', 'manager', 'super_admin'), userController.updateUser);
router.delete('/:id', validateParams, authorize('org_admin', 'super_admin'), userController.deleteUser);

// Role management routes
router.put('/:id/role', validateParams, authorize('org_admin', 'super_admin'), validate('assignRole'), userController.assignRole);
router.delete('/:id/role/:roleId', validateParams, authorize('org_admin', 'super_admin'), userController.removeRole);

module.exports = router;
