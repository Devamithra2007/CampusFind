const jwt = require('jsonwebtoken');
const pool = require('../config/db');

/**
 * Authentication Middleware
 * Validates JWT in the Authorization header: "Bearer <token>"
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No authorization token provided.'
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Invalid authorization token format.'
      });
    }

    const secret = process.env.JWT_SECRET || 'campusfind_jwt_secure_secret_key_2026_dev';
    const decoded = jwt.verify(token, secret);

    // Verify user still exists in database
    const [rows] = await pool.query(
      'SELECT id, full_name, student_staff_id, email, role FROM users WHERE id = ?',
      [decoded.id]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'User belonging to this token no longer exists.'
      });
    }

    req.user = rows[0];
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please log in again.'
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid or forged authentication token.'
    });
  }
};

/**
 * Optional Authentication Middleware
 * Populates req.user if valid token exists, but proceeds anyway if not
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const secret = process.env.JWT_SECRET || 'campusfind_jwt_secure_secret_key_2026_dev';
      const decoded = jwt.verify(token, secret);
      const [rows] = await pool.query(
        'SELECT id, full_name, student_staff_id, email, role FROM users WHERE id = ?',
        [decoded.id]
      );
      if (rows.length > 0) {
        req.user = rows[0];
      }
    }
  } catch (error) {
    // Ignore error for optional authentication
  }
  next();
};

/**
 * Role-Based Access Control: Admin only
 */
const authorizeAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. Admin privileges required for this action.'
    });
  }
  next();
};

/**
 * Role-Based Access Control: Staff or Admin
 */
const authorizeStaffOrAdmin = (req, res, next) => {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'staff')) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. Staff or Admin privileges required.'
    });
  }
  next();
};

module.exports = {
  authenticate,
  optionalAuth,
  authorizeAdmin,
  authorizeStaffOrAdmin
};
