export const getRefId = (ref) => {
  if (!ref) return null;
  if (typeof ref === 'string') return ref;
  if (ref.id) return String(ref.id);
  if (ref._id) return String(ref._id);
  return String(ref);
};

export const isGroupCreator = (group, userId) => {
  if (!group || !userId) return false;
  if (group.isCreator === true) return true;
  return getRefId(group.creator) === String(userId);
};

export const isGroupMember = (group, userId) => {
  if (!group || !userId) return false;
  if (isGroupCreator(group, userId)) return true;
  if (group.isMember === true) return true;

  const uid = String(userId);
  return (group.members || []).some((member) => getRefId(member) === uid);
};

export const getGroupCreatorId = (group) => {
  if (!group) return null;
  return getRefId(group.creator);
};

export const isPostAuthor = (post, userId) => {
  if (!post || !userId) return false;
  return getRefId(post.creator) === String(userId);
};

export const canModeratePost = (post, userId) => {
  if (!post || !userId) return false;
  if (isPostAuthor(post, userId)) return true;
  const groupCreatorId = getGroupCreatorId(post.group);
  return groupCreatorId === String(userId);
};

export const canEditPost = (post, userId) => isPostAuthor(post, userId);

export const canDeletePost = (post, userId) => canModeratePost(post, userId);
