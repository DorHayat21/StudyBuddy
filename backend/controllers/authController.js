const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generate JWT token for an authenticated user (used after register / login)
const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

/**
 * POST /api/auth/register
 * Create a new user account, hash password via the User model pre-save hook,
 * issue a JWT, and return a safe user object (no password).
 */
const register = async (req, res) => {
  try {
    const { name, email, password, major } = req.body;

    // Validate required registration fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'יש למלא שם, אימייל וסיסמה',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'הסיסמה חייבת להכיל לפחות 6 תווים',
      });
    }

    // Reject duplicate emails before attempting insert
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'כתובת האימייל כבר רשומה במערכת',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      // Optional study major — shown on the user's profile
      major: major ? String(major).trim() : '',
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      message: 'ההרשמה בוצעה בהצלחה',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: messages[0] || 'שגיאת ולידציה',
      });
    }

    // MongoDB duplicate-key race (unique email index)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'כתובת האימייל כבר רשומה במערכת',
      });
    }

    console.error('Register error:', error);
    return res.status(500).json({
      success: false,
      message: 'שגיאת שרת בעת ההרשמה',
    });
  }
};

/**
 * POST /api/auth/login
 * Authenticate with email + password: load the hash (select +password),
 * verify with bcrypt, then return a JWT and safe user profile.
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'יש למלא אימייל וסיסמה',
      });
    }

    // Password is excluded by default on the schema — request it explicitly for comparison
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'אימייל או סיסמה שגויים',
      });
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'אימייל או סיסמה שגויים',
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'התחברות בוצעה בהצלחה',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'שגיאת שרת בעת ההתחברות',
    });
  }
};

/**
 * GET /api/auth/me
 * Return the authenticated user's profile (req.user is set by the protect middleware).
 */
const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user.toSafeObject(),
    });
  } catch (error) {
    console.error('GetMe error:', error);
    return res.status(500).json({
      success: false,
      message: 'שגיאת שרת בעת שליפת פרטי משתמש',
    });
  }
};

module.exports = {
  register,
  login,
  getMe,
};
