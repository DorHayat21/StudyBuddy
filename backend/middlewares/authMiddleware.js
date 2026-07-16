const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Authentication middleware — verifies the Bearer JWT and attaches the user to req.user.
 * Applied to protected routes so controllers can rely on an authenticated identity.
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Extract JWT from the Authorization: Bearer <token> header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'אין הרשאת גישה. נדרשת התחברות',
      });
    }

    // Verify signature and expiration, then load the user from the database
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'המשתמש לא נמצא או שהטוקן אינו תקף',
      });
    }

    // Make the authenticated user available to downstream controllers
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'טוקן לא תקף או שפג תוקפו',
      });
    }

    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'שגיאת שרת באימות',
    });
  }
};

/**
 * Role-based authorization helper (optional) — restricts access when req.user.role is set.
 * Useful if role-based admin features are added later.
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'אין לך הרשאה לבצע פעולה זו',
    });
  }
  next();
};

module.exports = { protect, authorize };
