const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'שם מלא הוא שדה חובה'],
      trim: true,
      minlength: [2, 'השם חייב להכיל לפחות 2 תווים'],
      maxlength: [100, 'השם לא יכול לעלות על 100 תווים'],
    },
    email: {
      type: String,
      required: [true, 'אימייל הוא שדה חובה'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'כתובת אימייל לא תקינה'],
    },
    password: {
      type: String,
      required: [true, 'סיסמה היא שדה חובה'],
      minlength: [6, 'הסיסמה חייבת להכיל לפחות 6 תווים'],
      select: false,
    },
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
    profilePicture: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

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

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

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
