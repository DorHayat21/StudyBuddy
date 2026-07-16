const User = require('../models/User');
const Post = require('../models/Post');
const mongoose = require('mongoose');

// Cap base64 / data-URI avatar size to protect the database and request body limits
const MAX_PROFILE_PICTURE_LENGTH = 3_000_000;

/**
 * GET /api/users/profile/stats
 * Academic Impact metrics for the authenticated user only:
 * posts created, comments authored, and likes received on own posts.
 */
const getProfileStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const userObjectId = new mongoose.Types.ObjectId(userId);

    const [postsCreated, commentsResult, likesResult] = await Promise.all([
      Post.countDocuments({ creator: userId }),
      Post.aggregate([
        { $unwind: '$comments' },
        { $match: { 'comments.creator': userObjectId } },
        { $count: 'total' },
      ]),
      Post.aggregate([
        { $match: { creator: userObjectId } },
        {
          $group: {
            _id: null,
            total: { $sum: { $size: { $ifNull: ['$likes', []] } } },
          },
        },
      ]),
    ]);

    const stats = {
      postsCreated,
      commentsAuthored: commentsResult[0]?.total || 0,
      likesReceived: likesResult[0]?.total || 0,
    };

    return res.status(200).json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('Get profile stats error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בשליפת סטטיסטיקות פרופיל' });
  }
};

/**
 * PUT /api/users/profile
 * Update the authenticated user's own profile fields (name, bio, major, picture).
 * Users cannot update another account — identity comes from the JWT via protect middleware.
 */
const updateProfile = async (req, res) => {
  try {
    const { name, bio, major, profilePicture } = req.body;
    const updates = {};

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (trimmed.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'השם חייב להכיל לפחות 2 תווים',
        });
      }
      updates.name = trimmed;
    }

    if (bio !== undefined) {
      updates.bio = String(bio).trim();
    }

    if (major !== undefined) {
      updates.major = String(major).trim();
    }

    if (profilePicture !== undefined) {
      if (profilePicture && profilePicture.length > MAX_PROFILE_PICTURE_LENGTH) {
        return res.status(400).json({
          success: false,
          message: 'תמונת הפרופיל גדולה מדי. נסה/י תמונה קטנה יותר',
        });
      }
      updates.profilePicture = profilePicture || '';
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'לא נשלחו שדות לעדכון',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'המשתמש לא נמצא' });
    }

    return res.status(200).json({
      success: true,
      message: 'הפרופיל עודכן בהצלחה',
      user: user.toSafeObject(),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ success: false, message: messages[0] });
    }
    console.error('Update profile error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בעדכון פרופיל' });
  }
};

module.exports = { updateProfile, getProfileStats };
