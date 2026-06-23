const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'שם הקבוצה הוא שדה חובה'],
      trim: true,
      minlength: [2, 'שם הקבוצה חייב להכיל לפחות 2 תווים'],
      maxlength: [120, 'שם הקבוצה ארוך מדי'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'התיאור ארוך מדי'],
      default: '',
    },
    category: {
      type: String,
      required: [true, 'קטגוריה היא שדה חובה'],
      trim: true,
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    pendingMembers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    status: {
      type: String,
      enum: {
        values: ['public', 'private'],
        message: 'סטטוס קבוצה לא חוקי',
      },
      default: 'public',
    },
  },
  { timestamps: true }
);

const refId = (ref) => {
  if (!ref) return null;
  if (typeof ref === 'object' && ref._id) return ref._id.toString();
  if (typeof ref === 'object' && ref.id) return ref.id.toString();
  return ref.toString();
};

groupSchema.methods.isCreator = function isCreator(userId) {
  if (!userId) return false;
  return refId(this.creator) === userId.toString();
};

groupSchema.methods.isMember = function isMember(userId) {
  if (!userId) return false;
  const uid = userId.toString();
  if (this.isCreator(uid)) return true;
  return this.members.some((member) => refId(member) === uid);
};

groupSchema.methods.toSafeObject = function toSafeObject(currentUserId) {
  return {
    id: this._id,
    name: this.name,
    description: this.description,
    category: this.category,
    creator: this.creator,
    members: this.members,
    pendingMembers: this.pendingMembers,
    status: this.status,
    memberCount: this.members?.length || 0,
    isCreator: currentUserId ? this.isCreator(currentUserId) : false,
    isMember: currentUserId ? this.isMember(currentUserId) : false,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('Group', groupSchema);
