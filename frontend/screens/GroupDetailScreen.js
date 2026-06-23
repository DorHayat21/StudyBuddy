import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import AppHeader from '../components/AppHeader';
import PostCard from '../components/PostCard';
import InputField from '../components/InputField';
import ChipSelector from '../components/ChipSelector';
import PrimaryButton from '../components/PrimaryButton';
import GroupChatDrawer from '../components/GroupChatDrawer';
import AttachmentPicker from '../components/AttachmentPicker';
import EditPostModal from '../components/EditPostModal';
import GroupSettingsModal from '../components/GroupSettingsModal';
import GroupActivityAnalytics from '../components/GroupActivityAnalytics';
import UserAvatar from '../components/UserAvatar';
import {
  fetchGroupById,
  fetchPostsByGroup,
  fetchGroupStats,
  createPost,
  updatePost,
  deletePost,
  deleteGroup,
  updateGroup,
  approveMember,
  joinGroup,
  addComment,
  toggleLike,
} from '../services/api';
import { validatePostForm } from '../utils/validation';
import { isGroupCreator, isGroupMember } from '../utils/groupHelpers';
import { COLORS, POST_TYPES, RADIUS, SHADOW, SPACING } from '../constants/theme';

const EMPTY_POST_FORM = {
  title: '',
  content: '',
  type: 'question',
  attachmentUrl: '',
  attachmentType: '',
};

const GroupDetailScreen = ({ groupId, user, onBack }) => {
  const { width } = useWindowDimensions();
  const [group, setGroup] = useState(null);
  const [posts, setPosts] = useState([]);
  const [groupStats, setGroupStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [analyticsExpanded, setAnalyticsExpanded] = useState(true);
  const [loading, setLoading] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [postForm, setPostForm] = useState(EMPTY_POST_FORM);
  const [postErrors, setPostErrors] = useState({});
  const [posting, setPosting] = useState(false);
  const [showPostForm, setShowPostForm] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [savingGroup, setSavingGroup] = useState(false);
  const [deletingGroup, setDeletingGroup] = useState(false);

  const userId = user?.id || user?._id;

  const patchPost = (postId, updatedPost) => {
    setPosts((prev) =>
      prev.map((p) => ((p.id || p._id) === postId ? updatedPost : p))
    );
  };

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const response = await fetchGroupStats(groupId);
      if (response.success) setGroupStats(response.stats);
    } catch {
      /* non-blocking */
    } finally {
      setStatsLoading(false);
    }
  }, [groupId]);

  const loadData = useCallback(async () => {
    try {
      const [groupRes, postsRes] = await Promise.all([
        fetchGroupById(groupId),
        fetchPostsByGroup(groupId),
      ]);
      if (groupRes.success) setGroup(groupRes.group);
      if (postsRes.success) setPosts(postsRes.posts || []);
      loadStats();
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'לא ניתן לטעון את הקבוצה');
      onBack?.();
    } finally {
      setLoading(false);
    }
  }, [groupId, onBack, loadStats]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleJoin = async () => {
    try {
      const response = await joinGroup(groupId);
      Alert.alert('הצלחה', response.message);
      loadData();
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'הצטרפות נכשלה');
    }
  };

  const handleApprove = async (memberId) => {
    try {
      const response = await approveMember(groupId, memberId);
      Alert.alert('הצלחה', response.message);
      loadData();
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'אישור נכשל');
    }
  };

  const handleCreatePost = async () => {
    const errors = validatePostForm(postForm);
    setPostErrors(errors);
    if (Object.keys(errors).length) return;

    setPosting(true);
    try {
      const response = await createPost({ ...postForm, group: groupId });
      if (response.success && response.post) {
        setPosts((prev) => [response.post, ...prev]);
        loadStats();
      }
      setPostForm(EMPTY_POST_FORM);
      setShowPostForm(false);
      Alert.alert('הצלחה', response.message);
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'פרסום נכשל');
    } finally {
      setPosting(false);
    }
  };

  const handleEditPost = async (form) => {
    if (!editingPost) return;
    setSavingEdit(true);
    try {
      const postId = editingPost.id || editingPost._id;
      const response = await updatePost(postId, form);
      if (response.success && response.post) {
        setPosts((prev) =>
          prev.map((p) => ((p.id || p._id) === postId ? response.post : p))
        );
      }
      setEditingPost(null);
      Alert.alert('הצלחה', response.message);
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'עדכון נכשל');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePost = (post) => {
    Alert.alert('מחיקת פוסט', 'האם למחוק את הפוסט?', [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'מחק',
        style: 'destructive',
        onPress: async () => {
          try {
            const postId = post.id || post._id;
            await deletePost(postId);
            setPosts((prev) => prev.filter((p) => (p.id || p._id) !== postId));
          } catch (error) {
            Alert.alert('שגיאה', error.response?.data?.message || 'מחיקה נכשלה');
          }
        },
      },
    ]);
  };

  const handleLike = async (post) => {
    try {
      const postId = post.id || post._id;
      const response = await toggleLike(postId);
      if (response.success && response.post) {
        patchPost(postId, response.post);
      } else {
        throw new Error('Like failed');
      }
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'לייק נכשל');
      throw error;
    }
  };

  const handleAddComment = async (post, content) => {
    try {
      const postId = post.id || post._id;
      const response = await addComment(postId, content);
      if (response.success && response.post) {
        patchPost(postId, response.post);
        loadStats();
      }
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'הוספת תגובה נכשלה');
    }
  };

  const handleSaveGroupSettings = async (form) => {
    setSavingGroup(true);
    try {
      const response = await updateGroup(groupId, form);
      if (response.success && response.group) {
        setGroup(response.group);
        setSettingsOpen(false);
        Alert.alert('הצלחה', response.message || 'הקבוצה עודכנה בהצלחה');
      }
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'עדכון נכשל');
    } finally {
      setSavingGroup(false);
    }
  };

  const handleDeleteGroup = () => {
    Alert.alert(
      'מחיקת קבוצה',
      'פעולה זו תמחק את הקבוצה ואת כל הפוסטים שלה. האם להמשיך?',
      [
        { text: 'ביטול', style: 'cancel' },
        {
          text: 'מחק קבוצה',
          style: 'destructive',
          onPress: async () => {
            setDeletingGroup(true);
            try {
              await deleteGroup(groupId);
              Alert.alert('הצלחה', 'הקבוצה נמחקה בהצלחה');
              onBack?.();
            } catch (error) {
              Alert.alert('שגיאה', error.response?.data?.message || 'מחיקה נכשלה');
            } finally {
              setDeletingGroup(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!group) return null;

  const pending = group.pendingMembers || [];
  const members = group.members || [];
  const creatorName = group.creator?.name || 'לא ידוע';
  const userIsCreator = isGroupCreator(group, userId);
  const userIsMember = isGroupMember(group, userId);

  return (
    <View style={styles.container}>
      <AppHeader
        title={group.name}
        onBack={onBack}
        onSettingsPress={userIsCreator ? () => setSettingsOpen(true) : undefined}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <GroupActivityAnalytics
          stats={groupStats}
          loading={statsLoading}
          expanded={analyticsExpanded}
          onToggle={() => setAnalyticsExpanded((v) => !v)}
          chartWidth={width}
        />

        <View style={styles.infoCard}>
          <View style={styles.infoAccent} />
          <View style={styles.infoHeader}>
            <Text style={styles.groupTitle}>{group.name}</Text>
            {userIsCreator ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>⭐ מנהל/ת</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.desc}>{group.description || 'אין תיאור'}</Text>
          <View style={styles.tags}>
            <View style={styles.categoryTag}>
              <Text style={styles.categoryTagText}>📚 {group.category}</Text>
            </View>
            <View style={[styles.statusTag, group.status === 'private' && styles.statusPrivate]}>
              <Text style={styles.statusTagText}>
                {group.status === 'private' ? '🔒 פרטית' : '🌐 ציבורית'}
              </Text>
            </View>
            <Text style={styles.creatorTag}>יוצר/ת: {creatorName}</Text>
          </View>

          {!userIsMember ? (
            <PrimaryButton title="הצטרף לקבוצה" onPress={handleJoin} />
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>חברים ({members.length})</Text>
          {members.map((m) => (
            <View key={m.id || m._id} style={styles.memberRow}>
              <UserAvatar name={m.name} profilePicture={m.profilePicture} size={38} />
              <Text style={styles.memberName}>{m.name}</Text>
              {(group.creator?.id || group.creator?._id || group.creator)?.toString?.() ===
              (m.id || m._id)?.toString?.() ? (
                <Text style={styles.managerLabel}>מנהל/ת</Text>
              ) : null}
            </View>
          ))}
        </View>

        {userIsCreator && pending.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>בקשות הצטרפות ({pending.length})</Text>
            {pending.map((m) => (
              <View key={m.id || m._id} style={styles.pendingRow}>
                <Text style={styles.memberName}>{m.name}</Text>
                <TouchableOpacity
                  style={styles.approveBtn}
                  onPress={() => handleApprove(m.id || m._id)}
                >
                  <Text style={styles.approveText}>אשר</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ) : null}

        {userIsMember ? (
          <View style={styles.section}>
            {!showPostForm ? (
              <PrimaryButton title="פרסם פוסט חדש" onPress={() => setShowPostForm(true)} />
            ) : (
              <View style={styles.postForm}>
                <Text style={styles.sectionTitle}>פוסט חדש</Text>
                <InputField
                  label="כותרת"
                  value={postForm.title}
                  onChangeText={(v) => setPostForm((f) => ({ ...f, title: v }))}
                  placeholder="כותרת הפוסט"
                  error={postErrors.title}
                />
                <InputField
                  label="תוכן"
                  value={postForm.content}
                  onChangeText={(v) => setPostForm((f) => ({ ...f, content: v }))}
                  placeholder="כתב/י את תוכן הפוסט..."
                  multiline
                  numberOfLines={4}
                  error={postErrors.content}
                />
                <ChipSelector
                  label="סוג פוסט"
                  options={POST_TYPES}
                  value={postForm.type}
                  onChange={(v) => setPostForm((f) => ({ ...f, type: v }))}
                  error={postErrors.type}
                />
                <AttachmentPicker
                  attachmentUrl={postForm.attachmentUrl}
                  attachmentType={postForm.attachmentType}
                  onChange={({ attachmentUrl, attachmentType }) =>
                    setPostForm((f) => ({ ...f, attachmentUrl, attachmentType }))
                  }
                  onClear={() =>
                    setPostForm((f) => ({ ...f, attachmentUrl: '', attachmentType: '' }))
                  }
                />
                <PrimaryButton title="פרסם" onPress={handleCreatePost} loading={posting} />
                <PrimaryButton
                  title="ביטול"
                  onPress={() => {
                    setShowPostForm(false);
                    setPostForm(EMPTY_POST_FORM);
                  }}
                  variant="secondary"
                />
              </View>
            )}
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>פוסטים ({posts.length})</Text>
          {posts.length === 0 ? (
            <Text style={styles.emptyPosts}>אין פוסטים בקבוצה עדיין</Text>
          ) : (
            posts.map((post) => (
              <PostCard
                key={post.id || post._id}
                post={{
                  ...post,
                  group: post.group?.creator ? post.group : { ...post.group, creator: group.creator },
                }}
                currentUserId={userId}
                onDelete={handleDeletePost}
                onEdit={setEditingPost}
                onLike={handleLike}
                onAddComment={handleAddComment}
                showGroup={false}
                interactionsEnabled={userIsMember}
              />
            ))
          )}
        </View>
      </ScrollView>

      <GroupChatDrawer
        isOpen={chatOpen}
        onToggle={() => setChatOpen((v) => !v)}
        groupId={groupId}
        user={user}
        isMember={userIsMember}
      />

      <EditPostModal
        visible={!!editingPost}
        post={editingPost}
        onClose={() => setEditingPost(null)}
        onSave={handleEditPost}
        saving={savingEdit}
      />

      <GroupSettingsModal
        visible={settingsOpen}
        group={group}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveGroupSettings}
        onDelete={handleDeleteGroup}
        saving={savingGroup}
        deleting={deletingGroup}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  content: { padding: SPACING.md, paddingBottom: 100 },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOW.card,
  },
  infoAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: COLORS.purple,
  },
  infoHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
    marginTop: SPACING.xs,
  },
  groupTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.royalBlue,
    textAlign: 'right',
    writingDirection: 'rtl',
    flex: 1,
  },
  badge: {
    backgroundColor: COLORS.groupBadgeBg,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.purple,
    writingDirection: 'rtl',
  },
  desc: {
    fontSize: 15,
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 24,
    marginBottom: SPACING.sm,
  },
  tags: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  categoryTag: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  categoryTagText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.emerald,
    writingDirection: 'rtl',
  },
  statusTag: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  statusPrivate: { backgroundColor: '#FEE2E2' },
  statusTagText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
    writingDirection: 'rtl',
  },
  creatorTag: {
    fontSize: 13,
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
  },
  section: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.royalBlue,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.md,
  },
  memberRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    gap: SPACING.sm,
  },
  memberName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  managerLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.purple,
    writingDirection: 'rtl',
  },
  pendingRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  approveBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  approveText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
    writingDirection: 'rtl',
  },
  postForm: { marginTop: SPACING.sm },
  emptyPosts: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});

export default GroupDetailScreen;
