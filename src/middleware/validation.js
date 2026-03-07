const Joi = require('joi');

// Validation Schemas
const schemas = {
  // Auth Schemas
  register: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Please provide a valid email address.',
      'any.required': 'Email is required.'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'Password must be at least 6 characters.',
      'any.required': 'Password is required.'
    }),
    firstName: Joi.string().min(2).max(100).required().messages({
      'string.min': 'First name must be at least 2 characters.',
      'any.required': 'First name is required.'
    }),
    lastName: Joi.string().min(2).max(100).required().messages({
      'string.min': 'Last name must be at least 2 characters.',
      'any.required': 'Last name is required.'
    }),
    phone: Joi.string().optional(),
    tenantId: Joi.number().integer().optional()
  }),

  login: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Please provide a valid email address.',
      'any.required': 'Email is required.'
    }),
    password: Joi.string().required().messages({
      'any.required': 'Password is required.'
    })
  }),

  refreshToken: Joi.object({
    refreshToken: Joi.string().required().messages({
      'any.required': 'Refresh token is required.'
    })
  }),

  // User Schemas
  createUser: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    firstName: Joi.string().min(2).max(100).required(),
    lastName: Joi.string().min(2).max(100).required(),
    phone: Joi.string().optional(),
    dateOfBirth: Joi.date().optional(),
    gender: Joi.string().valid('male', 'female', 'other', 'prefer_not_to_say').optional(),
    address: Joi.string().optional(),
    city: Joi.string().optional(),
    state: Joi.string().optional(),
    zipCode: Joi.string().optional(),
    country: Joi.string().optional(),
    emergencyContactName: Joi.string().optional(),
    emergencyContactPhone: Joi.string().optional(),
    medicalConditions: Joi.string().optional(),
    allergies: Joi.string().optional(),
    role: Joi.string().valid(
      'org_admin', 'manager', 'trainer', 'front_desk',
      'accountant', 'member', 'premium_member', 'trial_member'
    ).default('member')
  }),

  updateUser: Joi.object({
    firstName: Joi.string().min(2).max(100).optional(),
    lastName: Joi.string().min(2).max(100).optional(),
    phone: Joi.string().optional(),
    dateOfBirth: Joi.date().optional(),
    gender: Joi.string().valid('male', 'female', 'other', 'prefer_not_to_say').optional(),
    address: Joi.string().optional().allow(''),
    city: Joi.string().optional().allow(''),
    state: Joi.string().optional().allow(''),
    zipCode: Joi.string().optional().allow(''),
    country: Joi.string().optional().allow(''),
    emergencyContactName: Joi.string().optional().allow(''),
    emergencyContactPhone: Joi.string().optional().allow(''),
    medicalConditions: Joi.string().optional().allow(''),
    allergies: Joi.string().optional().allow(''),
    isActive: Joi.boolean().optional()
  }),

  assignRole: Joi.object({
    roleId: Joi.number().integer().required().messages({
      'any.required': 'Role ID is required.'
    })
  }),

  // Tenant Schemas
  createTenant: Joi.object({
    name: Joi.string().min(2).max(255).required(),
    subdomain: Joi.string().min(2).max(100).required(),
    customDomain: Joi.string().domain().optional(),
    planType: Joi.string().valid('starter', 'professional', 'enterprise').default('starter'),
    adminEmail: Joi.string().email().required(),
    adminPassword: Joi.string().min(6).required(),
    adminFirstName: Joi.string().min(2).required(),
    adminLastName: Joi.string().min(2).required()
  }),

  registerTenant: Joi.object({
    name: Joi.string().min(2).max(255).required(),
    subdomain: Joi.string().min(2).max(100).required(),
    adminEmail: Joi.string().email().required(),
    adminPassword: Joi.string().min(6).required(),
    adminFirstName: Joi.string().min(2).required(),
    adminLastName: Joi.string().min(2).required(),
    phone: Joi.string().optional()
  }),

  updateTenant: Joi.object({
    name: Joi.string().min(2).max(255).optional(),
    customDomain: Joi.string().domain().optional().allow(''),
    primaryColor: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).optional(),
    secondaryColor: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).optional(),
    settings: Joi.object().optional(),
    isActive: Joi.boolean().optional()
  }),

  // Class Schemas
  createClass: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    description: Joi.string().optional(),
    category: Joi.string().optional(),
    difficultyLevel: Joi.string().valid('beginner', 'intermediate', 'advanced', 'all_levels').default('all_levels'),
    durationMinutes: Joi.number().integer().min(15).max(180).default(60),
    maxCapacity: Joi.number().integer().min(1).default(20),
    requiresMembershipLevel: Joi.string().optional()
  }),

  createClassSchedule: Joi.object({
    classId: Joi.number().integer().required(),
    facilityId: Joi.number().integer().optional(),
    instructorId: Joi.number().integer().required(),
    startTime: Joi.date().required(),
    endTime: Joi.date().required(),
    isRecurring: Joi.boolean().default(false),
    recurrencePattern: Joi.string().valid('daily', 'weekly', 'biweekly', 'monthly').optional(),
    recurrenceEndDate: Joi.date().optional(),
    maxCapacity: Joi.number().integer().optional()
  }),

  bookClass: Joi.object({
    scheduleId: Joi.number().integer().required()
  }),

  // Membership Schemas
  createMembershipPlan: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    description: Joi.string().optional(),
    price: Joi.number().positive().required(),
    billingCycle: Joi.string().valid('monthly', 'quarterly', 'yearly', 'one_time').default('monthly'),
    features: Joi.object().optional(),
    maxMembers: Joi.number().integer().optional(),
    allowsClassBooking: Joi.boolean().default(true),
    allowsFacilityBooking: Joi.boolean().default(false),
    allowsPersonalTraining: Joi.boolean().default(false)
  }),

  assignMembership: Joi.object({
    userId: Joi.number().integer().required(),
    planId: Joi.number().integer().required(),
    startDate: Joi.date().required(),
    endDate: Joi.date().required(),
    autoRenew: Joi.boolean().default(true)
  }),

  // Payment Schemas
  createPayment: Joi.object({
    userId: Joi.number().integer().required(),
    amount: Joi.number().positive().required(),
    currency: Joi.string().length(3).default('USD'),
    paymentType: Joi.string().valid('membership', 'class', 'product', 'personal_training', 'other').default('membership'),
    paymentMethod: Joi.string().valid('credit_card', 'debit_card', 'cash', 'bank_transfer', 'check', 'other').required(),
    description: Joi.string().optional()
  }),

  // Post Schemas
  createPost: Joi.object({
    content: Joi.string().min(1).max(5000).required(),
    postType: Joi.string().valid('text', 'image', 'video', 'achievement', 'challenge').default('text')
  }),

  // Challenge Schemas
  createChallenge: Joi.object({
    title: Joi.string().min(2).max(200).required(),
    description: Joi.string().optional(),
    challengeType: Joi.string().valid('steps', 'workouts', 'weight_loss', 'custom').default('custom'),
    targetValue: Joi.number().integer().optional(),
    targetUnit: Joi.string().optional(),
    startDate: Joi.date().required(),
    endDate: Joi.date().required()
  }),

  // Fitness Assessment Schemas
  createFitnessAssessment: Joi.object({
    userId: Joi.number().integer().required(),
    assessmentDate: Joi.date().required(),
    weightKg: Joi.number().positive().optional(),
    heightCm: Joi.number().positive().optional(),
    bodyFatPercentage: Joi.number().min(0).max(100).optional(),
    muscleMassKg: Joi.number().positive().optional(),
    chestCm: Joi.number().positive().optional(),
    waistCm: Joi.number().positive().optional(),
    hipsCm: Joi.number().positive().optional(),
    armsCm: Joi.number().positive().optional(),
    thighsCm: Joi.number().positive().optional(),
    pushupsCount: Joi.number().integer().min(0).optional(),
    situpsCount: Joi.number().integer().min(0).optional(),
    plankSeconds: Joi.number().integer().min(0).optional(),
    notes: Joi.string().optional(),
    goals: Joi.string().optional()
  }),

  // Pagination Schema
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    sortBy: Joi.string().optional(),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
    search: Joi.string().optional().allow('')
  }),

  sendMessage: Joi.object({
    recipientId: Joi.number().integer().required(),
    content: Joi.string().min(1).max(5000).required()
  })
};

// Validation Middleware Factory
const validate = (schemaName) => {
  return (req, res, next) => {
    const schema = schemas[schemaName];

    if (!schema) {
      return res.status(500).json({
        success: false,
        message: `Validation schema '${schemaName}' not found.`
      });
    }

    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed.',
        errors
      });
    }

    // Replace req.body with validated value
    req.body = value;
    next();
  };
};

// Query Validation Middleware
const validateQuery = (req, res, next) => {
  const schema = schemas.pagination;

  const { error, value } = schema.validate(req.query, {
    abortEarly: false
  });

  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message
    }));

    return res.status(400).json({
      success: false,
      message: 'Invalid query parameters.',
      errors
    });
  }

  req.pagination = value;
  next();
};

// Param Validation Middleware
const validateParams = (req, res, next) => {
  const { id } = req.params;

  if (!id || isNaN(parseInt(id))) {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID parameter.'
    });
  }

  next();
};

module.exports = {
  schemas,
  validate,
  validateQuery,
  validateParams
};
