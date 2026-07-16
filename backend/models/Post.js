const mongoose = require('mongoose');

/**
 * Nested comment document — stored as a subdocument array on each Post.
 */
const commentSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: [true, 'תוכן תגובה הוא שדה חובה'],
      trim: true,
      maxlength: [1000, 'התגובה ארוכה מדי'],
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

/**
 * Post schema — study content published inside a group (questions, summaries, exam prep).
 * Relationships: creator → User, group → Group; comments and likes are embedded / referenced lists.
 */
const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'כותרת הפוסט היא שדה חובה'],
      trim: true,
      minlength: [2, 'הכותרת קצרה מדי'],
      maxlength: [200, 'הכותרת ארוכה מדי'],
    },
    content: {
      type: String,
      required: [true, 'תוכן הפוסט הוא שדה חובה'],
      trim: true,
      minlength: [2, 'התוכן קצר מדי'],
    },
    // Constrained vocabulary used for filtering and search
    type: {
      type: String,
      enum: {
        values: ['question', 'summary', 'exam_prep'],
        message: 'סוג פוסט לא חוקי',
      },
      required: [true, 'סוג פוסט הוא שדה חובה'],
    },
    // Optional media / link attached to the post
    attachmentUrl: {
      type: String,
      trim: true,
      default: '',
    },
    attachmentType: {
      type: String,
      enum: ['', 'image', 'pdf', 'video', 'link'],
      default: '',
    },
    comments: [commentSchema],
    // Users who liked this post (ObjectId list; length = likes count)
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
  },
  { timestamps: true }
);

// Normalize populated or raw ObjectId refs to a string for comparisons
const refId = (ref) => {
  if (!ref) return null;
  if (typeof ref === 'object' && ref._id) return ref._id.toString();
  return ref.toString();
};

const mapCreator = (creator) => {
  if (!creator) return null;
  if (typeof creator === 'object' && creator.name) {
    return {
      id: creator._id || creator.id,
      name: creator.name,
      profilePicture: creator.profilePicture || '',
    };
  }
  return creator;
};

const mapComment = (comment) => ({
  id: comment._id,
  content: comment.content,
  createdAt: comment.createdAt,
  creator: mapCreator(comment.creator),
});

// Client-facing post DTO including engagement flags for the current user
postSchema.methods.toSafeObject = function toSafeObject(currentUserId) {
  const attachmentUrl =
    this.attachmentUrl || this.videoUrl || this.linkUrl || '';
  const uid = currentUserId ? currentUserId.toString() : null;

  return {
    id: this._id,
    title: this.title,
    content: this.content,
    type: this.type,
    attachmentUrl,
    attachmentType: this.attachmentType || '',
    comments: (this.comments || []).map(mapComment),
    likesCount: this.likes?.length || 0,
    likedByMe: uid
      ? (this.likes || []).some((likeId) => refId(likeId) === uid)
      : false,
    creator: mapCreator(this.creator),
    group: this.group,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('Post', postSchema);
