const mongoose = require('mongoose');

/**
 * Study group schema — public or private communities where members share posts and chat.
 * creator is the admin; members have full access; pendingMembers wait for approval on private groups.
 */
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
    // Subject / academic category used for search and discovery
    category: {
      type: String,
      required: [true, 'קטגוריה היא שדה חובה'],
      trim: true,
    },
    // Group owner / administrator — can edit, delete, and approve join requests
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
    // Join requests for private groups awaiting creator approval
    pendingMembers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    // public: anyone can join and view; private: membership required for content access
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

// Normalize ObjectId / populated document refs for equality checks
const refId = (ref) => {
  if (!ref) return null;
  if (typeof ref === 'object' && ref._id) return ref._id.toString();
  if (typeof ref === 'object' && ref.id) return ref.id.toString();
  return ref.toString();
};

// Whether the given user is the group creator (admin)
groupSchema.methods.isCreator = function isCreator(userId) {
  if (!userId) return false;
  return refId(this.creator) === userId.toString();
};

// Creators count as members for access checks even if omitted from the members array
groupSchema.methods.isMember = function isMember(userId) {
  if (!userId) return false;
  const uid = userId.toString();
  if (this.isCreator(uid)) return true;
  return this.members.some((member) => refId(member) === uid);
};

// Safe API payload including membership flags relative to the requesting user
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
