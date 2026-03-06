const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

// JWT Authentication Middleware
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from database with roles
    const [users] = await pool.execute(
      `SELECT u.*, t.subdomain as tenant_subdomain, t.name as tenant_name,
        JSON_ARRAYAGG(
          JSON_OBJECT(
            'id', r.id,
            'name', r.name,
            'display_name', r.display_name,
            'permissions', r.permissions
          )
        ) as roles
       FROM users u
       JOIN tenants t ON u.tenant_id = t.id
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       LEFT JOIN roles r ON ur.role_id = r.id
       WHERE u.id = ? AND u.is_active = TRUE
       GROUP BY u.id`,
      [decoded.userId]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'User not found or inactive.'
      });
    }

    const user = users[0];
    
    // Parse roles
    try {
      user.roles = JSON.parse(user.roles).filter(r => r.id !== null);
    } catch {
      user.roles = [];
    }

    // Attach user to request
    req.user = user;
    req.tenantId = user.tenant_id;
    
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired. Please login again.'
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token.'
      });
    }

    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Authentication error.'
    });
  }
};

// Role-Based Access Control Middleware
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    const userRoleNames = req.user.roles.map(r => r.name);
    const hasAllowedRole = allowedRoles.some(role => userRoleNames.includes(role));

    if (!hasAllowedRole) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions.',
        required: allowedRoles,
        current: userRoleNames
      });
    }

    next();
  };
};

// Permission-Based Access Control Middleware
const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    const hasPermission = req.user.roles.some(role => {
      const permissions = role.permissions || {};
      return permissions[permission] === true;
    });

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Missing permission: ${permission}`
      });
    }

    next();
  };
};

// Super Admin Only Middleware
const superAdminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.'
    });
  }

  const isSuperAdmin = req.user.roles.some(r => r.name === 'super_admin');
  
  if (!isSuperAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Super Admin access required.'
    });
  }

  next();
};

// Optional Auth Middleware (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [users] = await pool.execute(
      `SELECT u.*, t.subdomain as tenant_subdomain
       FROM users u
       JOIN tenants t ON u.tenant_id = t.id
       WHERE u.id = ? AND u.is_active = TRUE`,
      [decoded.userId]
    );

    if (users.length > 0) {
      req.user = users[0];
      req.tenantId = users[0].tenant_id;
    }

    next();
  } catch {
    // Silently continue without auth
    next();
  }
};

// Generate JWT Tokens
const generateTokens = (userId, tenantId) => {
  const accessToken = jwt.sign(
    { userId, tenantId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

  const refreshToken = jwt.sign(
    { userId, tenantId, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );

  return { accessToken, refreshToken };
};

module.exports = {
  authenticate,
  authorize,
  requirePermission,
  superAdminOnly,
  optionalAuth,
  generateTokens
};
