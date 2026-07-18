import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import AppHeader from '../components/AppHeader';
import PostCard from '../components/PostCard';
import EditPostModal from '../components/EditPostModal';
import UserAvatar from '../components/UserAvatar';
import { fetchFeed, fetchMyPosts, deletePost, updatePost, addComment, toggleLike } from '../services/api';
import { COLORS, FONT_FAMILY, RADIUS, SHADOW, SPACING } from '../constants/theme';

// Feed display modes: full feed vs. only the authenticated user's posts
const FEED_MODES = {
  all: 'all',
  mine: 'mine',
};

const FeedScreen = ({
  user,
  onLogout,
  onOpenSearch,
  onOpenProfile,
  searchResults,
  searchActive,
  onClearSearch,
  onPostsChange,
}) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [feedMode, setFeedMode] = useState(FEED_MODES.all);

  const userId = user?.id || user?._id;

  const syncPosts = (updater) => {
    const base = searchActive && searchResults ? searchResults : posts;
    const next = typeof updater === 'function' ? updater(base) : updater;
    setPosts(next);
    if (searchActive) onPostsChange?.(next);
  };

  // Loads data for the currently selected feed mode (all / mine)
  const loadFeed = useCallback(async () => {
    try {
      const response = feedMode === FEED_MODES.mine ? await fetchMyPosts() : await fetchFeed();
      if (response.success) syncPosts(response.posts || []);
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'לא ניתן לטעון את הפיד');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [searchActive, feedMode]);

  React.useEffect(() => {
    if (!searchActive) loadFeed();
  }, [loadFeed, searchActive]);

  React.useEffect(() => {
    if (searchActive && searchResults) {
      setPosts(searchResults);
      setLoading(false);
    }
  }, [searchActive, searchResults]);

  const handleRefresh = () => {
    if (searchActive) return;
    setRefreshing(true);
    loadFeed();
  };

  const handleModeChange = (mode) => {
    if (mode === feedMode) return;
    setFeedMode(mode);
    setLoading(true);
  };

  const handleEditPost = async (form) => {
    if (!editingPost) return;
    setSavingEdit(true);
    try {
      const postId = editingPost.id || editingPost._id;
      const response = await updatePost(postId, form);
      if (response.success && response.post) {
        syncPosts((prev) =>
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

  const handleDelete = (post) => {
    Alert.alert('מחיקת פוסט', 'האם למחוק את הפוסט?', [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'מחק',
        style: 'destructive',
        onPress: async () => {
          try {
            const postId = post.id || post._id;
            await deletePost(postId);
            syncPosts((prev) => prev.filter((p) => (p.id || p._id) !== postId));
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
        syncPosts((prev) =>
          prev.map((p) => ((p.id || p._id) === postId ? response.post : p))
        );
      } else {
        throw new Error('Like failed');
      }
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'לייק נכשל');
      throw error;
    }
  };

  const handleAddComment = async (post, content) => {
    const postId = post.id || post._id;
    const response = await addComment(postId, content);
    if (response.success && response.post) {
      syncPosts((prev) =>
        prev.map((p) => ((p.id || p._id) === postId ? response.post : p))
      );
    }
  };

  const displayPosts = searchActive && searchResults ? searchResults : posts;

  return (
    <View style={styles.container}>
      <AppHeader
        user={user}
        onLogout={onLogout}
        onOpenProfile={onOpenProfile}
        onSearchPress={onOpenSearch}
        compact
      />

      {searchActive ? (
        <View style={styles.searchBanner}>
          <Text style={styles.searchBannerText}>מציג תוצאות חיפוש</Text>
          <TouchableOpacity onPress={onClearSearch} activeOpacity={0.7}>
            <Text style={styles.clearSearch}>נקה</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.modeWrap}>
          <View style={styles.modeSegment}>
            <TouchableOpacity
              style={[styles.modeBtn, feedMode === FEED_MODES.mine && styles.modeBtnActive]}
              onPress={() => handleModeChange(FEED_MODES.mine)}
              activeOpacity={0.85}
            >
              <Text style={[styles.modeText, feedMode === FEED_MODES.mine && styles.modeTextActive]}>
                הפוסטים שלי
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeBtn, feedMode === FEED_MODES.all && styles.modeBtnActive]}
              onPress={() => handleModeChange(FEED_MODES.all)}
              activeOpacity={0.85}
            >
              <Text style={[styles.modeText, feedMode === FEED_MODES.all && styles.modeTextActive]}>
                כל הפוסטים
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.primary} />
        }
      >
        {!searchActive && !loading ? (
          <View style={styles.welcomeStrip}>
            <UserAvatar name={user?.name} profilePicture={user?.profilePicture} size={40} />
            <View style={styles.welcomeText}>
              <Text style={styles.welcomeTitle}>שלום, {user?.name?.split(' ')[0] || 'חבר/ה'}</Text>
              <Text style={styles.welcomeSub}>
                {user?.major ? `חוג: ${user.major}` : 'מה חדש בקבוצות שלך?'}
              </Text>
            </View>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
        ) : displayPosts.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {!searchActive && feedMode === FEED_MODES.mine
                ? 'עדיין לא פרסמת פוסטים'
                : 'אין פוסטים להצגה'}
            </Text>
            <Text style={styles.emptyText}>
              {!searchActive && feedMode === FEED_MODES.mine
                ? 'פרסם/י פוסט ראשון באחת מהקבוצות שלך — הוא יופיע כאן'
                : 'הצטרף/י לקבוצות לימוד ופרסם/י תוכן — כאן יופיעו הפוסטים הכי חמים!'}
            </Text>
          </View>
        ) : (
          displayPosts.map((post) => (
            <PostCard
              key={post.id || post._id}
              post={post}
              currentUserId={userId}
              onDelete={handleDelete}
              onEdit={setEditingPost}
              onLike={handleLike}
              onAddComment={handleAddComment}
              showGroup
            />
          ))
        )}
      </ScrollView>

      <EditPostModal
        visible={!!editingPost}
        post={editingPost}
        onClose={() => setEditingPost(null)}
        onSave={handleEditPost}
        saving={savingEdit}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  searchBanner: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(151, 231, 245, 0.35)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchBannerText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
    writingDirection: 'rtl',
  },
  clearSearch: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.error,
    writingDirection: 'rtl',
  },
  modeWrap: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modeSegment: {
    flexDirection: 'row-reverse',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.lg,
    padding: 4,
    maxWidth: 760,
    width: '100%',
    alignSelf: 'center',
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: RADIUS.md,
  },
  modeBtnActive: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.search,
  },
  modeText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
    fontFamily: FONT_FAMILY,
  },
  modeTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  scroll: { flex: 1 },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
    maxWidth: 760,
    width: '100%',
    alignSelf: 'center',
  },
  welcomeStrip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.card,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
    ...SHADOW.card,
  },
  welcomeText: { flex: 1 },
  welcomeTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    fontFamily: FONT_FAMILY,
  },
  welcomeSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2,
  },
  loader: { marginTop: SPACING.xl },
  empty: {
    alignItems: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.card,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    writingDirection: 'rtl',
    marginBottom: SPACING.sm,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 22,
  },
});

export default FeedScreen;
