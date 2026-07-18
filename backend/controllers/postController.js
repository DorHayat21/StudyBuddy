const Post = require('../models/Post');
const Group = require('../models/Group');

const VALID_ATTACHMENT_TYPES = ['', 'image', 'pdf', 'video', 'link'];

const USER_PUBLIC_FIELDS = 'name email profilePicture';

// Eager-load creator, group, comment authors, and likers for API responses
const populatePost = (query) =>
  query
    .populate('creator', USER_PUBLIC_FIELDS)
    .populate('group', 'name status category creator')
    .populate('comments.creator', USER_PUBLIC_FIELDS)
    .populate('likes', 'name profilePicture');

// Infer attachment type from URL when the client does not send one
const detectAttachmentType = (url) => {
  if (!url?.trim()) return '';
  const lower = url.toLowerCase();
  if (/\.(jpg|jpeg|png|gif|webp|bmp)(\?|$)/i.test(lower)) return 'image';
  if (/\.pdf(\?|$)/i.test(lower)) return 'pdf';
  if (/youtube|youtu\.be|vimeo|\.mp4|\.webm|\.ogg(\?|$)/i.test(lower)) return 'video';
  return 'link';
};

const getUserId = (user) => (user._id || user.id).toString();

// Public groups are readable by any authenticated user; private ones require membership
const canAccessGroup = async (groupId, userId) => {
  const group = await Group.findById(groupId);
  if (!group) return { allowed: false, group: null, message: 'הקבוצה לא נמצאה' };
  if (group.status === 'public' || group.isMember(userId)) {
    return { allowed: true, group };
  }
  return { allowed: false, group, message: 'אין גישה לקבוצה פרטית זו' };
};

// Author or group creator may delete a post
const canDeletePost = async (post, userId) => {
  const uid = userId.toString();
  if (post.creator.toString() === uid) return true;

  const group = await Group.findById(post.group);
  if (!group) return false;
  return group.isCreator(userId);
};

// Likes and comments require active group membership
const requireGroupMember = async (post, userId) => {
  const group = await Group.findById(post.group);
  if (!group) return { ok: false, message: 'הקבוצה לא נמצאה' };
  if (!group.isMember(userId)) {
    return { ok: false, message: 'יש להיות חבר/ה בקבוצה לביצוע פעולה זו' };
  }
  return { ok: true, group };
};

const sendPopulatedPost = async (res, postId, userId, message, status = 200) => {
  const populated = await populatePost(Post.findById(postId)).exec();
  if (!populated) {
    return res.status(404).json({ success: false, message: 'הפוסט לא נמצא' });
  }
  return res.status(status).json({
    success: true,
    message,
    post: populated.toSafeObject(userId),
  });
};

/**
 * POST /api/posts
 * Create a post inside a group — caller must be a member; validates required fields and attachment type.
 */
const createPost = async (req, res) => {
  try {
    const {
      title,
      content,
      type,
      attachmentUrl,
      attachmentType,
      group: groupId,
    } = req.body;

    if (!title || !content || !type || !groupId) {
      return res.status(400).json({
        success: false,
        message: 'יש למלא כותרת, תוכן, סוג פוסט וקבוצה',
      });
    }

    const access = await canAccessGroup(groupId, req.user._id);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: access.message });
    }

    if (!access.group.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'יש להצטרף לקבוצה לפני פרסום פוסט',
      });
    }

    const url = attachmentUrl?.trim() || '';
    const resolvedType =
      attachmentType && VALID_ATTACHMENT_TYPES.includes(attachmentType)
        ? attachmentType
        : url
          ? detectAttachmentType(url)
          : '';

    const post = await Post.create({
      title: title.trim(),
      content: content.trim(),
      type,
      attachmentUrl: url,
      attachmentType: resolvedType,
      creator: req.user._id,
      group: groupId,
      comments: [],
      likes: [],
    });

    return sendPopulatedPost(res, post._id, req.user._id, 'הפוסט פורסם בהצלחה', 201);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ success: false, message: messages[0] });
    }
    console.error('Create post error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת ביצירת פוסט' });
  }
};

/**
 * GET /api/posts/feed
 * Personalized feed: posts from groups the user belongs to and all public groups.
 */
const getFeed = async (req, res) => {
  try {
    const memberGroups = await Group.find({ members: req.user._id }).select('_id');
    const publicGroups = await Group.find({ status: 'public' }).select('_id');

    const groupIds = [
      ...new Set([
        ...memberGroups.map((g) => g._id.toString()),
        ...publicGroups.map((g) => g._id.toString()),
      ]),
    ];

    const posts = await populatePost(
      Post.find({ group: { $in: groupIds } }).sort({ createdAt: -1 })
    );

    return res.status(200).json({
      success: true,
      count: posts.length,
      posts: posts.map((p) => p.toSafeObject(req.user._id)),
    });
  } catch (error) {
    console.error('Get feed error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בשליפת פיד' });
  }
};

/**
 * GET /api/posts/mine
 * Posts authored by the authenticated user only, newest first.
 */
const getMyPosts = async (req, res) => {
  try {
    const posts = await populatePost(
      Post.find({ creator: req.user._id }).sort({ createdAt: -1 })
    );

    return res.status(200).json({
      success: true,
      count: posts.length,
      posts: posts.map((p) => p.toSafeObject(req.user._id)),
    });
  } catch (error) {
    console.error('Get my posts error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בשליפת הפוסטים שלך' });
  }
};

/**
 * GET /api/posts/search
 * Multi-parameter search (group, type, date range) with private-group access checks.
 */
const searchPosts = async (req, res) => {
  try {
    const { groupId, type, startDate, endDate } = req.query;
    const filter = {};

    if (groupId) {
      const access = await canAccessGroup(groupId, req.user._id);
      if (!access.allowed) {
        return res.status(403).json({ success: false, message: access.message });
      }
      filter.group = groupId;
    }

    if (type && ['question', 'summary', 'exam_prep'].includes(type)) {
      filter.type = type;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const posts = await populatePost(Post.find(filter).sort({ createdAt: -1 }));

    return res.status(200).json({
      success: true,
      count: posts.length,
      posts: posts.map((p) => p.toSafeObject(req.user._id)),
    });
  } catch (error) {
    console.error('Search posts error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בחיפוש פוסטים' });
  }
};

/**
 * GET /api/posts/group/:groupId
 * List posts in a single group after verifying the caller may view that group.
 */
const getPostsByGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const access = await canAccessGroup(groupId, req.user._id);

    if (!access.allowed) {
      return res.status(403).json({ success: false, message: access.message });
    }

    const posts = await populatePost(
      Post.find({ group: groupId }).sort({ createdAt: -1 })
    );

    return res.status(200).json({
      success: true,
      count: posts.length,
      posts: posts.map((p) => p.toSafeObject(req.user._id)),
    });
  } catch (error) {
    console.error('Get group posts error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בשליפת פוסטים' });
  }
};

/**
 * GET /api/posts/:id
 * Fetch one post by id if the user's group permissions allow it.
 */
const getPostById = async (req, res) => {
  try {
    const post = await populatePost(Post.findById(req.params.id));

    if (!post) {
      return res.status(404).json({ success: false, message: 'הפוסט לא נמצא' });
    }

    const access = await canAccessGroup(post.group._id || post.group, req.user._id);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: access.message });
    }

    return res.status(200).json({
      success: true,
      post: post.toSafeObject(req.user._id),
    });
  } catch (error) {
    console.error('Get post error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בשליפת פוסט' });
  }
};

/**
 * PUT /api/posts/:id
 * Update post content — only the original author may edit.
 */
const updatePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'הפוסט לא נמצא' });
    }

    if (post.creator.toString() !== getUserId(req.user)) {
      return res.status(403).json({
        success: false,
        message: 'ניתן לערוך רק פוסטים שפרסמת',
      });
    }

    const { title, content, type, attachmentUrl, attachmentType } = req.body;
    if (title) post.title = title.trim();
    if (content) post.content = content.trim();
    if (type && ['question', 'summary', 'exam_prep'].includes(type)) post.type = type;

    if (attachmentUrl !== undefined) {
      const url = attachmentUrl.trim();
      post.attachmentUrl = url;
      post.attachmentType = url
        ? attachmentType && VALID_ATTACHMENT_TYPES.includes(attachmentType)
          ? attachmentType
          : detectAttachmentType(url)
        : '';
    }

    await post.save();
    return sendPopulatedPost(res, post._id, req.user._id, 'הפוסט עודכן בהצלחה');
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ success: false, message: messages[0] });
    }
    console.error('Update post error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בעדכון פוסט' });
  }
};

/**
 * DELETE /api/posts/:id
 * Delete a post — allowed for the author or the group creator.
 */
const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'הפוסט לא נמצא' });
    }

    const allowed = await canDeletePost(post, req.user._id || req.user.id);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'אין לך הרשאה למחוק פוסט זה',
      });
    }

    await post.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'הפוסט נמחק בהצלחה',
    });
  } catch (error) {
    console.error('Delete post error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת במחיקת פוסט' });
  }
};

/**
 * POST /api/posts/:id/comments
 * Add a comment — requires group membership and non-empty content.
 */
const addComment = async (req, res) => {
  try {
    const { content } = req.body;

    if (!content?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'יש להזין תוכן לתגובה',
      });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'הפוסט לא נמצא' });
    }

    const access = await canAccessGroup(post.group, req.user._id);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: access.message });
    }

    const memberCheck = await requireGroupMember(post, req.user._id);
    if (!memberCheck.ok) {
      return res.status(403).json({ success: false, message: memberCheck.message });
    }

    post.comments.push({
      content: content.trim(),
      creator: req.user._id,
      createdAt: new Date(),
    });

    await post.save();

    const populated = await populatePost(Post.findById(post._id)).exec();
    const latestComment = populated.comments[populated.comments.length - 1];

    return res.status(201).json({
      success: true,
      message: 'התגובה נוספה בהצלחה',
      comment: {
        id: latestComment._id,
        content: latestComment.content,
        createdAt: latestComment.createdAt,
        creator: latestComment.creator
          ? {
              id: latestComment.creator._id || latestComment.creator.id,
              name: latestComment.creator.name,
              profilePicture: latestComment.creator.profilePicture || '',
            }
          : null,
      },
      post: populated.toSafeObject(req.user._id),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ success: false, message: messages[0] });
    }
    console.error('Add comment error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בהוספת תגובה' });
  }
};

/**
 * POST /api/posts/:id/like
 * Toggle like on a post — membership required; uses $addToSet / $pull for atomic updates.
 */
const toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'הפוסט לא נמצא' });
    }

    const access = await canAccessGroup(post.group, req.user._id);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: access.message });
    }

    const memberCheck = await requireGroupMember(post, req.user._id);
    if (!memberCheck.ok) {
      return res.status(403).json({ success: false, message: memberCheck.message });
    }

    const uid = req.user._id;
    const alreadyLiked = post.likes.some((id) => id.toString() === uid.toString());

    if (alreadyLiked) {
      await Post.findByIdAndUpdate(post._id, { $pull: { likes: uid } });
    } else {
      await Post.findByIdAndUpdate(post._id, { $addToSet: { likes: uid } });
    }

    return sendPopulatedPost(
      res,
      post._id,
      req.user._id,
      alreadyLiked ? 'הלייק הוסר' : 'אהבת את הפוסט!'
    );
  } catch (error) {
    console.error('Toggle like error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בלייק' });
  }
};

module.exports = {
  createPost,
  getFeed,
  getMyPosts,
  searchPosts,
  getPostsByGroup,
  getPostById,
  updatePost,
  deletePost,
  addComment,
  toggleLike,
};
