const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User schema — accounts that authenticate and interact with groups, posts, and chat.
 * Passwords are hashed before save and excluded from default queries; API responses use toSafeObject().
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'שם מלא הוא שדה חובה'],
      trim: true,
      minlength: [2, 'השם חייב להכיל לפחות 2 תווים'],
      maxlength: [100, 'השם לא יכול לעלות על 100 תווים'],
    },
    // Unique login identifier; normalized to lowercase to avoid duplicate accounts
    email: {
      type: String,
      required: [true, 'אימייל הוא שדה חובה'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'כתובת אימייל לא תקינה'],
    },
    // Hashed password — select: false so it is omitted unless explicitly requested (e.g. login)
    password: {
      type: String,
      required: [true, 'סיסמה היא שדה חובה'],
      minlength: [6, 'הסיסמה חייבת להכיל לפחות 6 תווים'],
      select: false,
    },
    // Optional profile fields shown on the Profile screen
    bio: {
      type: String,
      trim: true,
      maxlength: [500, 'הביוגרפיה ארוכה מדי'],
      default: '',
    },
    major: {
      type: String,
      trim: true,
      maxlength: [120, 'שם החוג ארוך מדי'],
      default: '',
    },
    // May hold a URL or a base64 data URI for the avatar
    profilePicture: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Hash password with bcrypt only when it was created or changed
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare a plain-text password with the stored hash (used during login)
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Public user shape returned to the client — never includes the password hash
userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    bio: this.bio || '',
    major: this.major || '',
    profilePicture: this.profilePicture || '',
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('User', userSchema);
