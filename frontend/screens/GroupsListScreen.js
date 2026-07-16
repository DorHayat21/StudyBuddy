import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  Modal,
  Animated,
} from 'react-native';
import AppHeader from '../components/AppHeader';
import InputField from '../components/InputField';
import ChipSelector from '../components/ChipSelector';
import PrimaryButton from '../components/PrimaryButton';
import { fetchMyGroups, fetchGroups, searchGroups, createGroup, joinGroup } from '../services/api';
import { validateGroupForm } from '../utils/validation';
import { isGroupCreator, isGroupMember } from '../utils/groupHelpers';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

const TABS = {
  mine: 'mine',
  discover: 'discover',
};

const MyGroupCard = ({ group, onPress, userId }) => {
  const statusLabel = group.status === 'private' ? 'פרטית' : 'ציבורית';
  const memberLabel = `${group.memberCount || group.members?.length || 0} חברים`;
  const userIsCreator = isGroupCreator(group, userId);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
      <View style={styles.cardHeader}>
        <Text style={styles.groupName}>{group.name}</Text>
        {userIsCreator ? (
          <View style={styles.creatorBadge}>
            <Text style={styles.creatorText}>מנהל/ת</Text>
          </View>
        ) : (
          <View style={styles.memberBadgeSmall}>
            <Text style={styles.memberBadgeText}>חבר/ה</Text>
          </View>
        )}
      </View>
      <Text style={styles.groupDesc} numberOfLines={2}>
        {group.description || 'אין תיאור'}
      </Text>
      <View style={styles.metaRow}>
        <Text style={styles.meta}>{group.category}</Text>
        <Text style={styles.meta}>·</Text>
        <Text style={styles.meta}>{statusLabel}</Text>
        <Text style={styles.meta}>·</Text>
        <Text style={styles.meta}>{memberLabel}</Text>
      </View>
      <Text style={styles.tapHint}>לחץ/י לצפייה בקבוצה ←</Text>
    </TouchableOpacity>
  );
};

const DiscoverGroupCard = ({ group, onJoin, joining }) => {
  const isPrivate = group.status === 'private';
  const memberLabel = `${group.memberCount || group.members?.length || 0} חברים`;
  const creatorName = group.creator?.name || 'משתמש';

  return (
    <View style={[styles.card, styles.discoverCard]}>
      <View style={styles.cardHeader}>
        <Text style={styles.groupName}>{group.name}</Text>
        {isPrivate ? (
          <View style={styles.privateBadge}>
            <Text style={styles.privateBadgeText}>פרטית</Text>
          </View>
        ) : (
          <View style={styles.publicBadge}>
            <Text style={styles.publicBadgeText}>ציבורית</Text>
          </View>
        )}
      </View>
      <Text style={styles.groupDesc} numberOfLines={2}>
        {group.description || 'אין תיאור'}
      </Text>
      <View style={styles.metaRow}>
        <Text style={styles.meta}>{group.category}</Text>
        <Text style={styles.meta}>·</Text>
        <Text style={styles.meta}>{memberLabel}</Text>
        <Text style={styles.meta}>·</Text>
        <Text style={styles.meta}>יוצר/ת: {creatorName}</Text>
      </View>
      <PrimaryButton
        title={isPrivate ? 'בקש הצטרפות' : 'הצטרפות לקבוצה'}
        onPress={() => onJoin(group)}
        loading={joining}
        variant={isPrivate ? 'primary' : 'success'}
        style={styles.joinBtn}
      />
    </View>
  );
};

const SegmentControl = ({ activeTab, onChange }) => (
  <View style={styles.segment}>
    <TouchableOpacity
      style={[styles.segmentBtn, activeTab === TABS.discover && styles.segmentBtnActive]}
      onPress={() => onChange(TABS.discover)}
      activeOpacity={0.85}
    >
      <Text style={[styles.segmentText, activeTab === TABS.discover && styles.segmentTextActive]}>
        גילוי קבוצות
      </Text>
    </TouchableOpacity>
    <TouchableOpacity
      style={[styles.segmentBtn, activeTab === TABS.mine && styles.segmentBtnActive]}
      onPress={() => onChange(TABS.mine)}
      activeOpacity={0.85}
    >
      <Text style={[styles.segmentText, activeTab === TABS.mine && styles.segmentTextActive]}>
        הקבוצות שלי
      </Text>
    </TouchableOpacity>
  </View>
);

const SuccessToast = ({ visible, message, opacity }) => {
  if (!visible) return null;
  return (
    <Animated.View style={[styles.toast, { opacity }]}>
      <Text style={styles.toastIcon}>✓</Text>
      <Text style={styles.toastText}>{message}</Text>
    </Animated.View>
  );
};

const GroupsListScreen = ({ user, onLogout, onOpenGroup, onOpenProfile }) => {
  const userId = user?.id || user?._id;
  const [activeTab, setActiveTab] = useState(TABS.mine);
  const [myGroups, setMyGroups] = useState([]);
  const [discoverGroups, setDiscoverGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [joiningId, setJoiningId] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    description: '',
    category: '',
    status: 'public',
  });
  const [createErrors, setCreateErrors] = useState({});
  const [creating, setCreating] = useState(false);
  const [discoverFilters, setDiscoverFilters] = useState({ name: '', category: '' });
  const [toast, setToast] = useState({ visible: false, message: '' });
  const toastOpacity = useRef(new Animated.Value(0)).current;

  const showToast = (message) => {
    setToast({ visible: true, message });
    Animated.sequence([
      Animated.timing(toastOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.delay(2200),
      Animated.timing(toastOpacity, { toValue: 0, duration: 280, useNativeDriver: true }),
    ]).start(() => setToast({ visible: false, message: '' }));
  };

  const loadMyGroups = useCallback(async () => {
    const response = await fetchMyGroups();
    if (response.success) setMyGroups(response.groups || []);
    return response.groups || [];
  }, []);

  const loadDiscoverGroups = useCallback(async (filters = discoverFilters) => {
    const hasFilters = filters.name.trim() || filters.category.trim();
    const response = hasFilters
      ? await searchGroups({
          name: filters.name.trim() || undefined,
          category: filters.category.trim() || undefined,
        })
      : await fetchGroups();

    if (response.success) {
      const available = (response.groups || []).filter((g) => {
        if (isGroupMember(g, userId)) return false;
        // Hide groups where the user already has a pending join request
        const pending = g.pendingMembers || [];
        const alreadyPending = pending.some((m) => {
          const id = (m?.id || m?._id || m)?.toString?.();
          return id && id === userId?.toString();
        });
        return !alreadyPending;
      });
      setDiscoverGroups(available);
    }
  }, [discoverFilters, userId]);

  const loadCurrentTab = useCallback(
    async (tab = activeTab) => {
      try {
        if (tab === TABS.mine) {
          await loadMyGroups();
        } else {
          await loadDiscoverGroups();
        }
      } catch (error) {
        Alert.alert('שגיאה', error.response?.data?.message || 'לא ניתן לטעון קבוצות');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeTab, loadMyGroups, loadDiscoverGroups]
  );

  useEffect(() => {
    setLoading(true);
    loadCurrentTab(activeTab);
  }, [activeTab]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setLoading(true);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadCurrentTab(activeTab);
  };

  const handleDiscoverSearch = () => {
    setLoading(true);
    loadDiscoverGroups(discoverFilters).finally(() => setLoading(false));
  };

  const handleJoin = async (group) => {
    const groupId = group.id || group._id;
    const isPrivate = group.status === 'private';
    setJoiningId(groupId);
    try {
      const response = await joinGroup(groupId);
      const successMessage = isPrivate
        ? response.message || 'בקשת ההצטרפות נשלחה. ממתין/ה לאישור מנהל/ת הקבוצה'
        : response.message || 'הצטרפת לקבוצה בהצלחה!';
      showToast(successMessage);

      setDiscoverGroups((prev) => prev.filter((g) => (g.id || g._id) !== groupId));

      // Only public joins become members immediately — switch to My Groups
      if (!isPrivate) {
        await loadMyGroups();
        setTimeout(() => {
          setActiveTab(TABS.mine);
        }, 600);
      }
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'הצטרפות נכשלה');
    } finally {
      setJoiningId(null);
    }
  };

  const openCreateModal = () => {
    setCreateErrors({});
    setShowCreate(true);
  };

  const handleCreate = async () => {
    const trimmedForm = {
      name: createForm.name?.trim() || '',
      description: createForm.description?.trim() || '',
      category: createForm.category?.trim() || '',
      status: createForm.status === 'private' ? 'private' : 'public',
    };

    const errors = validateGroupForm(trimmedForm);
    setCreateErrors(errors);
    if (Object.keys(errors).length > 0) {
      Alert.alert('שגיאה', Object.values(errors)[0]);
      return;
    }

    setCreating(true);
    try {
      const response = await createGroup(trimmedForm);
      if (!response?.success) {
        Alert.alert('שגיאה', response?.message || 'יצירת קבוצה נכשלה');
        return;
      }

      setShowCreate(false);
      setCreateForm({ name: '', description: '', category: '', status: 'public' });
      setCreateErrors({});

      if (response.group) {
        const newGroupId = response.group.id || response.group._id;
        setMyGroups((prev) => [
          response.group,
          ...prev.filter((g) => (g.id || g._id) !== newGroupId),
        ]);
      }

      await loadMyGroups();
      setActiveTab(TABS.mine);
      showToast(response.message || 'הקבוצה נוצרה בהצלחה!');
      if (response.group) onOpenGroup?.(response.group);
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        (error?.message === 'Network Error'
          ? 'לא ניתן להתחבר לשרת. ודא/י שהשרת פעיל.'
          : null) ||
        'יצירת קבוצה נכשלה';
      Alert.alert('שגיאה', message);
    } finally {
      setCreating(false);
    }
  };

  const list = activeTab === TABS.mine ? myGroups : discoverGroups;

  return (
    <View style={styles.container}>
      <AppHeader user={user} onLogout={onLogout} onOpenProfile={onOpenProfile} compact />

      <View style={styles.segmentWrap}>
        <SegmentControl activeTab={activeTab} onChange={handleTabChange} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {activeTab === TABS.mine ? (
          <>
            <PrimaryButton
              title="צור קבוצה חדשה"
              onPress={openCreateModal}
              style={styles.createBtn}
            />
            <Text style={styles.sectionHint}>
              קבוצות שיצרת או שהצטרפת אליהן
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.sectionHint}>
              גלה קבוצות חדשות — ציבוריות להצטרפות מיידית, או פרטיות עם בקשת אישור
            </Text>
            <View style={styles.searchCard}>
              <Text style={styles.searchTitle}>חיפוש בקבוצות</Text>
              <InputField
                label="שם קבוצה"
                value={discoverFilters.name}
                onChangeText={(v) => setDiscoverFilters((f) => ({ ...f, name: v }))}
                placeholder="חפש לפי שם..."
              />
              <InputField
                label="קטגוריה"
                value={discoverFilters.category}
                onChangeText={(v) => setDiscoverFilters((f) => ({ ...f, category: v }))}
                placeholder="למשל: מתמטיקה, מדעי המחשב..."
              />
              <PrimaryButton title="חפש" onPress={handleDiscoverSearch} />
              <PrimaryButton
                title="הצג הכל"
                variant="secondary"
                onPress={() => {
                  setDiscoverFilters({ name: '', category: '' });
                  setLoading(true);
                  loadDiscoverGroups({ name: '', category: '' }).finally(() => setLoading(false));
                }}
              />
            </View>
          </>
        )}

        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
        ) : list.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {activeTab === TABS.mine ? 'אין לך קבוצות עדיין' : 'לא נמצאו קבוצות חדשות'}
            </Text>
            <Text style={styles.emptyText}>
              {activeTab === TABS.mine
                ? 'צור קבוצה חדשה או עבור/י ל"גילוי קבוצות" כדי למצוא קבוצות להצטרפות'
                : 'נסה/י לשנות את החיפוש, או שכל הקבוצות הזמינות כבר ב"הקבוצות שלי"'}
            </Text>
            {activeTab === TABS.mine ? (
              <TouchableOpacity
                style={styles.discoverLink}
                onPress={() => handleTabChange(TABS.discover)}
              >
                <Text style={styles.discoverLinkText}>עבור לגילוי קבוצות ←</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : activeTab === TABS.mine ? (
          myGroups.map((group) => (
            <MyGroupCard
              key={group.id || group._id}
              group={group}
              userId={userId}
              onPress={() => onOpenGroup(group)}
            />
          ))
        ) : (
          discoverGroups.map((group) => (
            <DiscoverGroupCard
              key={group.id || group._id}
              group={group}
              onJoin={handleJoin}
              joining={joiningId === (group.id || group._id)}
            />
          ))
        )}
      </ScrollView>

      <SuccessToast visible={toast.visible} message={toast.message} opacity={toastOpacity} />

      <Modal
        visible={showCreate}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCreate(false)}
      >
        <View style={styles.modalOverlay}>
          <ScrollView
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>יצירת קבוצה חדשה</Text>
              <Text style={styles.modalSubtitle}>
                בעת יצירת הקבוצה, תהיה/י מנהל/ת הקבוצה באופן אוטומטי
              </Text>

              <InputField
                label="שם הקבוצה"
                value={createForm.name}
                onChangeText={(v) => setCreateForm((f) => ({ ...f, name: v }))}
                placeholder="שם הקבוצה"
                error={createErrors.name}
              />
              <InputField
                label="תיאור"
                value={createForm.description}
                onChangeText={(v) => setCreateForm((f) => ({ ...f, description: v }))}
                placeholder="תאר את הקבוצה..."
                multiline
                numberOfLines={3}
              />
              <InputField
                label="קטגוריה"
                value={createForm.category}
                onChangeText={(v) => setCreateForm((f) => ({ ...f, category: v }))}
                placeholder="למשל: פיזיקה, היסטוריה..."
                error={createErrors.category}
              />
              <ChipSelector
                label="סוג קבוצה"
                options={[
                  { value: 'public', label: 'ציבורית' },
                  { value: 'private', label: 'פרטית' },
                ]}
                value={createForm.status}
                onChange={(v) => setCreateForm((f) => ({ ...f, status: v }))}
              />

              <PrimaryButton title="צור קבוצה" onPress={handleCreate} loading={creating} />
              <PrimaryButton
                title="ביטול"
                onPress={() => setShowCreate(false)}
                variant="secondary"
              />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  segmentWrap: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  segment: {
    flexDirection: 'row-reverse',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.lg,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: RADIUS.md,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.search,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
  },
  segmentTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  scroll: { flex: 1 },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    maxWidth: 760,
    width: '100%',
    alignSelf: 'center',
  },
  createBtn: { marginBottom: SPACING.sm },
  sectionHint: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.md,
    lineHeight: 20,
  },
  searchCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.card,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  searchTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.sm,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.card,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  discoverCard: {
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  groupName: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    flex: 1,
  },
  creatorBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    marginRight: SPACING.sm,
  },
  creatorText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    writingDirection: 'rtl',
  },
  publicBadge: {
    backgroundColor: COLORS.successLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    marginRight: SPACING.sm,
  },
  publicBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.success,
    writingDirection: 'rtl',
  },
  privateBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    marginRight: SPACING.sm,
  },
  privateBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    writingDirection: 'rtl',
  },
  memberBadgeSmall: {
    backgroundColor: COLORS.searchBg,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    marginRight: SPACING.sm,
  },
  memberBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
  },
  groupDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 20,
    marginBottom: SPACING.sm,
  },
  metaRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: SPACING.xs,
  },
  meta: {
    fontSize: 13,
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
  },
  tapHint: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '600',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: SPACING.xs,
  },
  joinBtn: { marginTop: SPACING.sm },
  loader: { marginTop: SPACING.xl },
  empty: {
    alignItems: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    fontSize: 17,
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
  discoverLink: {
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  discoverLinkText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
    writingDirection: 'rtl',
  },
  toast: {
    position: 'absolute',
    bottom: SPACING.xl,
    left: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: COLORS.success,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    zIndex: 999,
  },
  toastIcon: {
    fontSize: 20,
    color: COLORS.white,
    fontWeight: '800',
    marginLeft: SPACING.sm,
  },
  toastText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    paddingVertical: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xxl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxWidth: 660,
    width: '100%',
    alignSelf: 'center',
    ...SHADOW.card,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.sm,
  },
  modalSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.xl,
    lineHeight: 22,
  },
});

export default GroupsListScreen;
