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
import { fetchFeed, deletePost, updatePost, addComment, toggleLike } from '../services/api';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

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

  const userId = user?.id || user?._id;

  const syncPosts = (updater) => {
    const base = searchActive && searchResults ? searchResults : posts;
    const next = typeof updater === 'function' ? updater(base) : updater;
    setPosts(next);
    if (searchActive) onPostsChange?.(next);
  };

  const loadFeed = useCallback(async () => {
    try {
      const response = await fetchFeed();
      if (response.success) syncPosts(response.posts || []);
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'לא ניתן לטעון את הפיד');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [searchActive]);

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
        title="פיד"
        user={user}
        onLogout={onLogout}
        onOpenProfile={onOpenProfile}
        compact
      />

      <View style={styles.searchSection}>
        <TouchableOpacity
          style={styles.searchBar}
          onPress={onOpenSearch}
          activeOpacity={0.85}
        >
          <Text style={styles.searchIcon}>🔍</Text>
          <Text style={styles.searchPlaceholder}>חיפוש מתקדם בפוסטים...</Text>
        </TouchableOpacity>
      </View>

      {searchActive ? (
        <View style={styles.searchBanner}>
          <Text style={styles.searchBannerText}>📋 מציג תוצאות חיפוש</Text>
          <TouchableOpacity onPress={onClearSearch} activeOpacity={0.7}>
            <Text style={styles.clearSearch}>אפס ✕</Text>
          </TouchableOpacity>
        </View>
      ) : null}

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
              <Text style={styles.welcomeTitle}>שלום, {user?.name?.split(' ')[0] || 'חבר/ה'}! 👋</Text>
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
            <Text style={styles.emptyIcon}>📚</Text>
            <Text style={styles.emptyTitle}>אין פוסטים להצגה</Text>
            <Text style={styles.emptyText}>
              הצטרף/י לקבוצות לימוד ופרסם/י תוכן — כאן יופיעו הפוסטים הכי חמים!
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
  searchSection: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  searchBar: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: COLORS.searchBg,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.search,
    gap: SPACING.sm,
  },
  searchIcon: { fontSize: 16 },
  searchPlaceholder: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    fontWeight: '500',
  },
  scroll: { flex: 1 },
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },
  searchBanner: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EDE9FE',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#DDD6FE',
  },
  searchBannerText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.purple,
    writingDirection: 'rtl',
  },
  clearSearch: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.error,
    writingDirection: 'rtl',
  },
  welcomeStrip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
    ...SHADOW.card,
  },
  welcomeText: { flex: 1 },
  welcomeTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.royalBlue,
    textAlign: 'right',
    writingDirection: 'rtl',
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
    borderRadius: RADIUS.lg,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  emptyIcon: { fontSize: 52, marginBottom: SPACING.md },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '900',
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
