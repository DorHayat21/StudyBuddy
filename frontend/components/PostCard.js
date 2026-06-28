import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Animated,
  Platform,
} from 'react-native';
import { COLORS, FONT_FAMILY, RADIUS, SHADOW, SPACING, webTransition } from '../constants/theme';
import { POST_TYPE_LABELS } from '../utils/validation';
import { canEditPost, canDeletePost, getRefId } from '../utils/groupHelpers';
import { formatRelativeTimeHebrew } from '../utils/time';
import UserAvatar from './UserAvatar';
import MediaPreview from './MediaPreview';

const TYPE_COLORS = {
  question: { bg: 'rgba(0, 157, 209, 0.12)', text: '#01377D' },
  summary: { bg: 'rgba(38, 177, 112, 0.12)', text: '#26B170' },
  exam_prep: { bg: 'rgba(220, 76, 76, 0.1)', text: '#DC4C4C' },
};

const CommentRow = ({ comment }) => {
  const creator = comment.creator || {};
  const name = creator.name || 'משתמש';
  return (
    <View style={styles.commentRow}>
      <UserAvatar
        name={name}
        profilePicture={creator.profilePicture}
        size={34}
      />
      <View style={styles.commentBubble}>
        <Text style={styles.commentAuthor}>{name}</Text>
        <Text style={styles.commentText}>{comment.content}</Text>
        <Text style={styles.commentTime}>{formatRelativeTimeHebrew(comment.createdAt)}</Text>
      </View>
    </View>
  );
};

const PostCard = ({
  post,
  currentUserId,
  onDelete,
  onEdit,
  onLike,
  onAddComment,
  showGroup = true,
  interactionsEnabled = true,
}) => {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [liking, setLiking] = useState(false);
  const [localLiked, setLocalLiked] = useState(post.likedByMe ?? false);
  const [localCount, setLocalCount] = useState(post.likesCount ?? 0);
  const [pressed, setPressed] = useState(false);

  const likeScale = useRef(new Animated.Value(1)).current;
  const countScale = useRef(new Animated.Value(1)).current;

  const showEdit = canEditPost(post, currentUserId);
  const showDelete = canDeletePost(post, currentUserId);
  const comments = post.comments || [];
  const creator = post.creator || {};
  const typeStyle = TYPE_COLORS[post.type] || TYPE_COLORS.question;

  useEffect(() => {
    setLocalLiked(post.likedByMe ?? false);
    setLocalCount(post.likesCount ?? 0);
  }, [post.likedByMe, post.likesCount]);

  const popLikeAnimation = () => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(likeScale, { toValue: 1.35, duration: 120, useNativeDriver: true }),
        Animated.spring(likeScale, { toValue: 1, friction: 4, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(countScale, { toValue: 1.25, duration: 100, useNativeDriver: true }),
        Animated.spring(countScale, { toValue: 1, friction: 5, useNativeDriver: true }),
      ]),
    ]).start();
  };

  const handleLike = async () => {
    if (!interactionsEnabled || liking) return;

    const prevLiked = localLiked;
    const prevCount = localCount;
    const nextLiked = !prevLiked;
    const nextCount = nextLiked ? prevCount + 1 : Math.max(0, prevCount - 1);

    setLocalLiked(nextLiked);
    setLocalCount(nextCount);
    popLikeAnimation();
    setLiking(true);

    try {
      await onLike?.(post);
    } catch {
      setLocalLiked(prevLiked);
      setLocalCount(prevCount);
    } finally {
      setLiking(false);
    }
  };

  const handleSubmitComment = async () => {
    const trimmed = commentText.trim();
    if (!trimmed || submittingComment) return;
    setSubmittingComment(true);
    try {
      await onAddComment?.(post, trimmed);
      setCommentText('');
      setCommentsOpen(true);
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.header}>
        <UserAvatar
          name={creator.name}
          profilePicture={creator.profilePicture}
          size={48}
        />
        <View style={styles.headerInfo}>
          <Text style={styles.author}>{creator.name || 'משתמש'}</Text>
          <View style={styles.metaRow}>
            {showGroup && post.group?.name ? (
              <View style={styles.groupBadge}>
                <Text style={styles.groupName}>{post.group.name}</Text>
              </View>
            ) : null}
            <Text style={styles.timeText}>{formatRelativeTimeHebrew(post.createdAt)}</Text>
          </View>
        </View>
        <View style={[styles.typeBadge, { backgroundColor: typeStyle.bg }]}>
          <Text style={[styles.typeText, { color: typeStyle.text }]}>
            {POST_TYPE_LABELS[post.type] || post.type}
          </Text>
        </View>
      </View>

      <Text style={styles.title}>{post.title}</Text>
      <Text style={styles.content}>{post.content}</Text>

      <MediaPreview
        attachmentUrl={post.attachmentUrl}
        attachmentType={post.attachmentType}
        videoUrl={post.videoUrl}
        linkUrl={post.linkUrl}
      />

      {localCount > 0 ? (
        <View style={styles.likesRow}>
          <Animated.View style={{ transform: [{ scale: countScale }] }}>
            <View style={styles.likesPill}>
              <Text style={styles.likesIcon}>👍</Text>
              <Text style={styles.likesCount}>{localCount}</Text>
            </View>
          </Animated.View>
        </View>
      ) : null}

      <View style={styles.interactions}>
        <TouchableOpacity
          style={[styles.interactionBtn, localLiked && styles.interactionBtnActive]}
          onPress={handleLike}
          activeOpacity={0.7}
          disabled={!interactionsEnabled || liking}
        >
          {liking ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Animated.Text
              style={[
                styles.interactionText,
                localLiked && styles.interactionTextActive,
                { transform: [{ scale: likeScale }] },
              ]}
            >
              {localLiked ? 'אהבתי' : 'לייק'}
            </Animated.Text>
          )}
        </TouchableOpacity>
        <View style={styles.divider} />
        <TouchableOpacity
          style={styles.interactionBtn}
          onPress={() => setCommentsOpen((v) => !v)}
          activeOpacity={0.7}
        >
          <Text style={styles.interactionText}>
            תגובה {comments.length > 0 ? `(${comments.length})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {commentsOpen ? (
        <View style={styles.commentsSection}>
          {comments.length === 0 ? (
            <Text style={styles.noComments}>אין תגובות עדיין — היה/י הראשון/ה</Text>
          ) : (
            comments.map((c) => (
              <CommentRow
                key={c.id || c._id || `${getRefId(c.creator)}-${c.createdAt}`}
                comment={c}
              />
            ))
          )}

          {interactionsEnabled ? (
            <View style={styles.commentInputRow}>
              <TouchableOpacity
                style={[styles.sendCommentBtn, !commentText.trim() && styles.sendCommentDisabled]}
                onPress={handleSubmitComment}
                disabled={!commentText.trim() || submittingComment}
                activeOpacity={0.8}
              >
                {submittingComment ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.sendCommentText}>שלח</Text>
                )}
              </TouchableOpacity>
              <TextInput
                style={styles.commentInput}
                value={commentText}
                onChangeText={setCommentText}
                placeholder="כתוב/י תגובה..."
                placeholderTextColor={COLORS.textSecondary}
                textAlign="right"
                multiline
                maxLength={1000}
              />
            </View>
          ) : null}
        </View>
      ) : null}

      {showEdit || showDelete ? (
        <View style={styles.manageActions}>
          {showEdit ? (
            <TouchableOpacity style={styles.manageBtn} onPress={() => onEdit?.(post)} activeOpacity={0.7}>
              <Text style={styles.editText}>ערוך</Text>
            </TouchableOpacity>
          ) : null}
          {showDelete ? (
            <TouchableOpacity style={styles.manageBtn} onPress={() => onDelete?.(post)} activeOpacity={0.7}>
              <Text style={styles.deleteText}>מחק</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.card,
    marginBottom: SPACING.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
    ...webTransition(),
  },
  cardPressed: {
    borderColor: COLORS.secondary,
    ...SHADOW.cardHover,
  },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    padding: SPACING.lg,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  headerInfo: { flex: 1 },
  author: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  metaRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    marginTop: 4,
  },
  groupBadge: {
    backgroundColor: COLORS.groupBadgeBg,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  groupName: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    writingDirection: 'rtl',
  },
  timeText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
    fontWeight: '500',
  },
  typeBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  typeText: { fontSize: 11, fontWeight: '600', writingDirection: 'rtl' },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xs,
    lineHeight: 26,
    fontFamily: FONT_FAMILY,
  },
  content: {
    fontSize: 15,
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 24,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.sm,
    fontFamily: FONT_FAMILY,
  },
  likesRow: {
    flexDirection: 'row-reverse',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  likesPill: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    gap: 4,
  },
  likesIcon: { fontSize: 13 },
  likesCount: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  interactions: {
    flexDirection: 'row-reverse',
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    marginTop: SPACING.xs,
  },
  interactionBtn: {
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  interactionBtnActive: { backgroundColor: COLORS.primaryLight },
  interactionText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
    fontFamily: FONT_FAMILY,
  },
  interactionTextActive: { color: COLORS.primary },
  divider: { width: 1, backgroundColor: COLORS.borderLight },
  commentsSection: {
    backgroundColor: COLORS.backgroundAlt,
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  noComments: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: SPACING.sm,
  },
  commentRow: {
    flexDirection: 'row-reverse',
    marginBottom: SPACING.sm,
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  commentBubble: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  commentAuthor: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  commentText: {
    fontSize: 14,
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 21,
    marginTop: 2,
  },
  commentTime: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'right',
    marginTop: 4,
    writingDirection: 'rtl',
  },
  commentInputRow: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-end',
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
  commentInput: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 90,
    writingDirection: 'rtl',
  },
  sendCommentBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    minWidth: 56,
    alignItems: 'center',
  },
  sendCommentDisabled: { opacity: 0.45 },
  sendCommentText: { color: COLORS.white, fontWeight: '600', fontSize: 14 },
  manageActions: {
    flexDirection: 'row-reverse',
    padding: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    gap: SPACING.md,
  },
  manageBtn: { paddingVertical: SPACING.xs },
  editText: { color: COLORS.primary, fontWeight: '600', fontSize: 13, writingDirection: 'rtl' },
  deleteText: { color: COLORS.error, fontWeight: '600', fontSize: 13, writingDirection: 'rtl' },
});

export default PostCard;
