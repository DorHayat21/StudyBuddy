const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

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

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'יש למלא אימייל וסיסמה',
      });
    }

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
