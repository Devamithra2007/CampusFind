const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// Helper to generate JWT token
const generateToken = (user) => {
  const secret = process.env.JWT_SECRET || 'campusfind_jwt_secure_secret_key_2026_dev';
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role
    },
    secret,
    { expiresIn: '7d' }
  );
};

/**
 * Register User
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const {
      full_name,
      name, // support both name and full_name
      student_staff_id,
      id: providedId,
      email,
      password,
      confirm_password,
      confirmPassword,
      role
    } = req.body;

    const actualName = (full_name || name || '').trim();
    const actualId = (student_staff_id || providedId || '').trim();
    const actualEmail = (email || '').trim().toLowerCase();
    const actualPassword = password || '';
    const actualConfirm = confirm_password || confirmPassword || '';

    // Normalize role: only student, faculty, or staff permitted via public registration
    let normalizedRole = (role || 'student').toLowerCase();
    if (normalizedRole === 'staff / admin') normalizedRole = 'staff';
    if (normalizedRole === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin accounts cannot be created through public registration.'
      });
    }
    if (!['student', 'faculty', 'staff'].includes(normalizedRole)) {
      normalizedRole = 'student';
    }

    // Validation
    if (!actualName) {
      return res.status(400).json({
        success: false,
        message: 'Full name is required.'
      });
    }

    if (actualName.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be at least 3 characters long.'
      });
    }

    if (!actualId) {
      return res.status(400).json({
        success: false,
        message: 'Student or Staff ID is required.'
      });
    }

    if (!actualEmail) {
      return res.status(400).json({
        success: false,
        message: 'Campus email address is required.'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(actualEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email format.'
      });
    }

    if (!actualPassword) {
      return res.status(400).json({
        success: false,
        message: 'Password is required.'
      });
    }

    if (actualPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.'
      });
    }

    if (actualConfirm && actualPassword !== actualConfirm) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.'
      });
    }

    // Check duplicate email
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ?',
      [actualEmail]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(actualPassword, salt);

    // Insert user
    const [result] = await pool.query(
      `INSERT INTO users (full_name, student_staff_id, email, password, role)
       VALUES (?, ?, ?, ?, ?)`,
      [actualName, actualId, actualEmail, hashedPassword, normalizedRole]
    );

    const newUser = {
      id: result.insertId,
      full_name: actualName,
      name: actualName,
      student_staff_id: actualId,
      email: actualEmail,
      role: normalizedRole
    };

    const token = generateToken(newUser);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: {
        id: newUser.id,
        name: newUser.full_name,
        full_name: newUser.full_name,
        email: newUser.email,
        student_staff_id: newUser.student_staff_id,
        role: newUser.role
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Login User
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const actualEmail = (email || '').trim().toLowerCase();
    const actualPassword = password || '';

    if (!actualEmail || !actualPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.'
      });
    }

    // Find user in database
    const [users] = await pool.query(
      'SELECT id, full_name, student_staff_id, email, password, role FROM users WHERE email = ?',
      [actualEmail]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const user = users[0];

    // Verify password with bcrypt
    const isMatch = await bcrypt.compare(actualPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // Generate JWT
    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.full_name,
        full_name: user.full_name,
        email: user.email,
        student_staff_id: user.student_staff_id,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Profile of Logged-In User
 * GET /api/auth/me
 */
const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: {
      id: req.user.id,
      name: req.user.full_name,
      full_name: req.user.full_name,
      email: req.user.email,
      student_staff_id: req.user.student_staff_id,
      role: req.user.role
    }
  });
};

module.exports = {
  register,
  login,
  getMe
};
