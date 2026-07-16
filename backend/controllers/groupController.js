const Group = require('../models/Group');
const Post = require('../models/Post');

// Populate creator and membership lists for client-facing group payloads
const populateGroup = (query) =>
  query
    .populate('creator', 'name email profilePicture')
    .populate('members', 'name email profilePicture')
    .populate('pendingMembers', 'name email profilePicture');

/**
 * POST /api/groups
 * Create a study group — the authenticated user becomes creator and first member.
 */
const createGroup = async (req, res) => {
  try {
    const { name, description, category, status } = req.body;

    if (!name || !category) {
      return res.status(400).json({
        success: false,
        message: 'יש למלא שם קבוצה וקטגוריה',
      });
    }

    const userId = req.user._id || req.user.id;

    const group = await Group.create({
      name: name.trim(),
      description: description?.trim() || '',
      category: category.trim(),
      status: status === 'private' ? 'private' : 'public',
      creator: userId,
      members: [userId],
    });

    const populated = await populateGroup(Group.findById(group._id));

    return res.status(201).json({
      success: true,
      message: 'הקבוצה נוצרה בהצלחה! את/ה מנהל/ת הקבוצה',
      group: populated.toSafeObject(userId),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ success: false, message: messages[0] });
    }
    console.error('Create group error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת ביצירת קבוצה' });
  }
};

/**
 * GET /api/groups/mine
 * Groups where the user is a member or the creator (My Groups tab).
 */
const getMyGroups = async (req, res) => {
  try {
    const groups = await populateGroup(
      Group.find({
        $or: [{ members: req.user._id }, { creator: req.user._id }],
      }).sort({ updatedAt: -1 })
    );

    return res.status(200).json({
      success: true,
      count: groups.length,
      groups: groups.map((g) => g.toSafeObject(req.user._id)),
    });
  } catch (error) {
    console.error('Get my groups error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בשליפת הקבוצות שלי' });
  }
};

/**
 * GET /api/groups
 * List all groups (used for discovery; private groups still appear but content access is restricted elsewhere).
 */
const getGroups = async (req, res) => {
  try {
    const groups = await populateGroup(Group.find().sort({ createdAt: -1 }));
    return res.status(200).json({
      success: true,
      count: groups.length,
      groups: groups.map((g) => g.toSafeObject(req.user._id)),
    });
  } catch (error) {
    console.error('Get groups error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בשליפת קבוצות' });
  }
};

/**
 * GET /api/groups/search
 * Filter groups by name, category, and/or public/private status (case-insensitive text match).
 */
const searchGroups = async (req, res) => {
  try {
    const { name, category, status } = req.query;
    const filter = {};

    if (name?.trim()) {
      filter.name = { $regex: name.trim(), $options: 'i' };
    }
    if (category?.trim()) {
      filter.category = { $regex: category.trim(), $options: 'i' };
    }
    if (status === 'public' || status === 'private') {
      filter.status = status;
    }

    const groups = await populateGroup(Group.find(filter).sort({ createdAt: -1 }));

    return res.status(200).json({
      success: true,
      count: groups.length,
      groups: groups.map((g) => g.toSafeObject(req.user._id)),
    });
  } catch (error) {
    console.error('Search groups error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בחיפוש קבוצות' });
  }
};

/**
 * GET /api/groups/:id
 * Fetch a single group — private groups require membership to view details.
 */
const getGroupById = async (req, res) => {
  try {
    const group = await populateGroup(Group.findById(req.params.id));

    if (!group) {
      return res.status(404).json({ success: false, message: 'הקבוצה לא נמצאה' });
    }

    const isMember = group.isMember(req.user._id);
    if (group.status === 'private' && !isMember) {
      return res.status(403).json({
        success: false,
        message: 'קבוצה פרטית – נדרשת חברות כדי לצפות',
      });
    }

    return res.status(200).json({
      success: true,
      group: group.toSafeObject(req.user._id),
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'מזהה קבוצה לא תקין' });
    }
    console.error('Get group error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בשליפת קבוצה' });
  }
};

/**
 * PUT /api/groups/:id
 * Update group metadata — only the creator (admin) may edit.
 */
const updateGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ success: false, message: 'הקבוצה לא נמצאה' });
    }

    const userId = req.user._id || req.user.id;
    if (!group.isCreator(userId)) {
      return res.status(403).json({
        success: false,
        message: 'רק יוצר/ת הקבוצה יכול/ה לערוך אותה',
      });
    }

    const { name, description, category } = req.body;

    if (!name?.trim() && !description?.trim() && !category?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'יש לספק לפחות שדה אחד לעדכון',
      });
    }

    if (name?.trim()) group.name = name.trim();
    if (description !== undefined) group.description = description.trim();
    if (category?.trim()) group.category = category.trim();

    await group.save();
    const populated = await populateGroup(Group.findById(group._id));

    return res.status(200).json({
      success: true,
      message: 'הקבוצה עודכנה בהצלחה',
      group: populated.toSafeObject(userId),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ success: false, message: messages[0] });
    }
    console.error('Update group error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בעדכון קבוצה' });
  }
};

/**
 * DELETE /api/groups/:id
 * Delete a group and all of its posts — creator only.
 */
const deleteGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ success: false, message: 'הקבוצה לא נמצאה' });
    }

    const userId = req.user._id || req.user.id;
    if (!group.isCreator(userId)) {
      return res.status(403).json({
        success: false,
        message: 'רק יוצר/ת הקבוצה יכול/ה למחוק אותה',
      });
    }

    await Post.deleteMany({ group: group._id });
    await group.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'הקבוצה נמחקה בהצלחה',
    });
  } catch (error) {
    console.error('Delete group error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת במחיקת קבוצה' });
  }
};

/**
 * POST /api/groups/:id/join
 * Join a public group immediately, or queue a pending request for private groups.
 */
const joinGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ success: false, message: 'הקבוצה לא נמצאה' });
    }

    if (group.isMember(req.user._id)) {
      return res.status(400).json({ success: false, message: 'כבר את/ה חבר/ה בקבוצה' });
    }

    if (group.status === 'public') {
      group.members.push(req.user._id);
      await group.save();
      const populated = await populateGroup(Group.findById(group._id));
      return res.status(200).json({
        success: true,
        message: 'הצטרפת לקבוצה בהצלחה!',
        group: populated.toSafeObject(req.user._id),
      });
    }

    // Private group: place the user in pendingMembers until the creator approves
    const alreadyPending = group.pendingMembers.some(
      (id) => id.toString() === req.user._id.toString()
    );
    if (alreadyPending) {
      return res.status(400).json({ success: false, message: 'בקשת ההצטרפות כבר נשלחה' });
    }

    group.pendingMembers.push(req.user._id);
    await group.save();
    const populated = await populateGroup(Group.findById(group._id));

    return res.status(200).json({
      success: true,
      message: 'בקשת ההצטרפות נשלחה. ממתין/ה לאישור מנהל/ת הקבוצה',
      group: populated.toSafeObject(req.user._id),
    });
  } catch (error) {
    console.error('Join group error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בהצטרפות לקבוצה' });
  }
};

/**
 * POST /api/groups/:id/approve
 * Creator-only: move a pending user into members after a private-group join request.
 */
const approveMember = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, message: 'יש לציין משתמש לאישור' });
    }

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ success: false, message: 'הקבוצה לא נמצאה' });
    }

    if (!group.isCreator(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'רק יוצר/ת הקבוצה יכול/ה לאשר חברים',
      });
    }

    const pendingIndex = group.pendingMembers.findIndex(
      (id) => id.toString() === userId.toString()
    );

    if (pendingIndex === -1) {
      return res.status(400).json({ success: false, message: 'לא נמצאה בקשת הצטרפות למשתמש זה' });
    }

    group.pendingMembers.splice(pendingIndex, 1);

    if (!group.isMember(userId)) {
      group.members.push(userId);
    }

    await group.save();
    const populated = await populateGroup(Group.findById(group._id));

    return res.status(200).json({
      success: true,
      message: 'המשתמש אושר והצטרף לקבוצה',
      group: populated.toSafeObject(req.user._id),
    });
  } catch (error) {
    console.error('Approve member error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת באישור חבר' });
  }
};

/**
 * GET /api/groups/:id/stats
 * Aggregate post and comment counts for group activity analytics (membership required for private groups).
 */
const getGroupStats = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ success: false, message: 'הקבוצה לא נמצאה' });
    }

    const isMember = group.isMember(req.user._id);
    if (group.status === 'private' && !isMember) {
      return res.status(403).json({
        success: false,
        message: 'קבוצה פרטית – נדרשת חברות כדי לצפות בסטטיסטיקות',
      });
    }

    const result = await Post.aggregate([
      { $match: { group: group._id } },
      {
        $group: {
          _id: null,
          totalPosts: { $sum: 1 },
          totalComments: { $sum: { $size: { $ifNull: ['$comments', []] } } },
        },
      },
    ]);

    const stats = {
      totalPosts: result[0]?.totalPosts || 0,
      totalComments: result[0]?.totalComments || 0,
      totalActivity: (result[0]?.totalPosts || 0) + (result[0]?.totalComments || 0),
    };

    return res.status(200).json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('Get group stats error:', error);
    return res.status(500).json({ success: false, message: 'שגיאת שרת בשליפת סטטיסטיקות קבוצה' });
  }
};

module.exports = {
  createGroup,
  getMyGroups,
  getGroups,
  searchGroups,
  getGroupById,
  getGroupStats,
  updateGroup,
  deleteGroup,
  joinGroup,
  approveMember,
};
