import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { BarChart } from 'react-native-chart-kit';
import AppHeader from '../components/AppHeader';
import UserAvatar from '../components/UserAvatar';
import EditProfileModal from '../components/EditProfileModal';
import PrimaryButton from '../components/PrimaryButton';
import { fetchCurrentUser, updateProfile, fetchProfileStats } from '../services/api';
import { saveUser } from '../services/authStorage';
import { formatRelativeTimeHebrew } from '../utils/time';
import { COLORS, FONT_FAMILY, RADIUS, SHADOW, SPACING, TYPOGRAPHY } from '../constants/theme';

const CHART_LABEL_STYLE = {
  fontSize: 11,
  fontWeight: '700',
  ...(FONT_FAMILY ? { fontFamily: FONT_FAMILY } : {}),
};

const CHART_CONFIG = {
  backgroundColor: COLORS.white,
  backgroundGradientFrom: COLORS.white,
  backgroundGradientTo: COLORS.white,
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(1, 55, 125, ${opacity})`,
  labelColor: (opacity = 1) => `rgba(31, 41, 55, ${opacity})`,
  barPercentage: 0.65,
  propsForBackgroundLines: { stroke: COLORS.borderLight },
  propsForLabels: CHART_LABEL_STYLE,
  propsForVerticalLabels: CHART_LABEL_STYLE,
  propsForHorizontalLabels: CHART_LABEL_STYLE,
  propsForTopLabels: CHART_LABEL_STYLE,
};

const PROFILE_CONTENT_MAX_WIDTH = 720;

const PersonalImpactChart = ({ stats, loading, chartWidth }) => {
  if (loading) {
    return (
      <View style={styles.chartLoading}>
        <ActivityIndicator size="small" color={COLORS.primary} />
        <Text style={styles.chartLoadingText}>טוען נתוני השפעה...</Text>
      </View>
    );
  }

  if (!stats) {
    return <Text style={styles.chartEmpty}>לא ניתן לטעון סטטיסטיקות</Text>;
  }

  const posts = Number(stats.postsCreated) || 0;
  const likes = Number(stats.likesReceived) || 0;
  const comments = Number(stats.commentsAuthored) || 0;
  const hasData = posts + likes + comments > 0;
  const maxVal = Math.max(posts, likes, comments, 1);
  const barChartWidth = Math.max(
    Math.min(chartWidth, PROFILE_CONTENT_MAX_WIDTH) - SPACING.lg * 4,
    300
  );
  const chartData = {
    labels: ['הפוסטים שלי', 'לייקים שצברתי', 'תגובות שרשמתי'],
    datasets: [{ data: [posts, likes, comments] }],
  };

  return (
    <View style={styles.analyticsCard}>
      <Text style={styles.analyticsTitle}>ההשפעה האקדמית שלי</Text>
      <Text style={styles.analyticsSubtitle}>סיכום הפעילות שלך ב-StudyBuddy</Text>

      <View style={styles.statPills}>
        <View style={[styles.statPill, { backgroundColor: COLORS.statBlueBg }]}>
          <Text style={[styles.statPillValue, { color: COLORS.primary }]}>{posts}</Text>
          <Text style={styles.statPillLabel}>פוסטים</Text>
        </View>
        <View style={[styles.statPill, { backgroundColor: COLORS.statPurpleBg }]}>
          <Text style={[styles.statPillValue, { color: COLORS.purple }]}>{likes}</Text>
          <Text style={styles.statPillLabel}>לייקים</Text>
        </View>
        <View style={[styles.statPill, { backgroundColor: COLORS.statGreenBg }]}>
          <Text style={[styles.statPillValue, { color: COLORS.emerald }]}>{comments}</Text>
          <Text style={styles.statPillLabel}>תגובות</Text>
        </View>
      </View>

      {hasData ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <BarChart
            data={chartData}
            width={barChartWidth}
            height={220}
            yAxisLabel=""
            yAxisSuffix=""
            chartConfig={{
              ...CHART_CONFIG,
              color: (opacity = 1) => `rgba(26, 35, 126, ${opacity})`,
            }}
            fromZero
            showValuesOnTopOfBars
            style={styles.barChart}
          />
        </ScrollView>
      ) : (
        <View style={styles.emptyChart}>
          <Text style={styles.emptyChartText}>
            עדיין אין נתונים — פרסם/י פוסט ראשון והתחיל/י לצבור השפעה!
          </Text>
        </View>
      )}

      {hasData ? (
        <View style={styles.progressSection}>
          {[
            { label: 'הפוסטים שלי', value: posts, color: COLORS.primary },
            { label: 'לייקים שצברתי', value: likes, color: COLORS.purple },
            { label: 'תגובות שרשמתי', value: comments, color: COLORS.emerald },
          ].map((item) => (
            <View key={item.label} style={styles.progressRow}>
              <Text style={styles.progressLabel}>{item.label}</Text>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.max((item.value / maxVal) * 100, item.value > 0 ? 8 : 0)}%`,
                      backgroundColor: item.color,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.progressValue, { color: item.color }]}>{item.value}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
};

const ProfileScreen = ({ user, onUserUpdate, onLogout }) => {
  const { width } = useWindowDimensions();
  const [profile, setProfile] = useState(user);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const response = await fetchProfileStats();
      if (response.success) setStats(response.stats);
    } catch {
      /* stats are non-blocking */
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      const response = await fetchCurrentUser();
      if (response.success && response.user) {
        setProfile(response.user);
        await saveUser(response.user);
        onUserUpdate?.(response.user);
      }
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'לא ניתן לטעון פרופיל');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    loadProfile();
    loadStats();
  }, [loadProfile, loadStats]);

  const handleSaveProfile = async (form) => {
    setSaving(true);
    try {
      const response = await updateProfile(form);
      if (response.success && response.user) {
        setProfile(response.user);
        await saveUser(response.user);
        onUserUpdate?.(response.user);
        setEditOpen(false);
        loadStats();
        Alert.alert('הצלחה', response.message);
      }
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'עדכון פרופיל נכשל');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const memberSince = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('he-IL', {
        month: 'long',
        year: 'numeric',
      })
    : '';

  return (
    <View style={styles.container}>
      <AppHeader user={profile} onLogout={onLogout} compact />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <UserAvatar
              name={profile?.name}
              profilePicture={profile?.profilePicture}
              size={80}
              style={styles.avatar}
            />
          </View>

          <Text style={styles.name}>{profile?.name || 'משתמש'}</Text>
          <Text style={styles.email}>{profile?.email}</Text>
          {profile?.major ? (
            <View style={styles.majorBadge}>
              <Text style={styles.majorText}>{profile.major}</Text>
            </View>
          ) : (
            <Text style={styles.noMajor}>הוסף/י חוג לימוד בעריכת הפרופיל</Text>
          )}

          {profile?.bio ? (
            <View style={styles.bioBox}>
              <Text style={styles.bioLabel}>אודות</Text>
              <Text style={styles.bioText}>{profile.bio}</Text>
            </View>
          ) : (
            <View style={styles.bioBox}>
              <Text style={styles.bioPlaceholder}>ספר/י על עצמך — מה את/ה לומד/ת? מה מעניין אותך?</Text>
            </View>
          )}

          {memberSince ? (
            <Text style={styles.memberSince}>חבר/ה מאז {memberSince}</Text>
          ) : null}

          <PrimaryButton title="ערוך פרופיל" onPress={() => setEditOpen(true)} style={styles.editButton} />

          {onLogout ? (
            <TouchableOpacity style={styles.logoutBtn} onPress={onLogout} activeOpacity={0.7}>
              <Text style={styles.logoutText}>יציאה מהחשבון</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <PersonalImpactChart stats={stats} loading={statsLoading} chartWidth={width} />

        {profile?.updatedAt ? (
          <Text style={styles.updatedAt}>
            עודכן {formatRelativeTimeHebrew(profile.updatedAt)}
          </Text>
        ) : null}
      </ScrollView>

      <EditProfileModal
        visible={editOpen}
        user={profile}
        onClose={() => setEditOpen(false)}
        onSave={handleSaveProfile}
        saving={saving}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  profileCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.card,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  profileTop: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  avatar: {
    borderWidth: 3,
    borderColor: COLORS.border,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    writingDirection: 'rtl',
    marginBottom: SPACING.xs,
    textAlign: 'center',
    fontFamily: FONT_FAMILY,
  },
  majorBadge: {
    backgroundColor: COLORS.groupBadgeBg,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    marginBottom: SPACING.md,
  },
  majorText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
    writingDirection: 'rtl',
  },
  noMajor: {
    fontSize: 13,
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
    marginBottom: SPACING.sm,
    fontStyle: 'italic',
  },
  email: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    writingDirection: 'rtl',
    textAlign: 'center',
  },
  bioBox: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  bioLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.xs,
  },
  bioText: {
    fontSize: 15,
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 22,
  },
  bioPlaceholder: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 21,
    fontStyle: 'italic',
  },
  memberSince: {
    fontSize: 12,
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
    marginBottom: SPACING.md,
  },
  editButton: {
    width: '100%',
  },
  logoutBtn: { marginTop: SPACING.sm, paddingVertical: SPACING.sm },
  logoutText: {
    color: COLORS.error,
    fontWeight: '700',
    fontSize: 14,
    writingDirection: 'rtl',
  },
  analyticsCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.card,
    padding: SPACING.lg,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  analyticsTitle: {
    ...TYPOGRAPHY.h3,
    fontSize: 20,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.xs,
  },
  analyticsSubtitle: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.md,
  },
  statPills: {
    flexDirection: 'row-reverse',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  statPill: {
    flex: 1,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  statPillValue: {
    fontSize: 20,
    fontWeight: '700',
    fontFamily: FONT_FAMILY,
  },
  statPillLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  chartLoading: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    marginTop: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xxl,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  chartLoadingText: {
    ...TYPOGRAPHY.caption,
    marginTop: SPACING.sm,
    writingDirection: 'rtl',
  },
  chartEmpty: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
    marginTop: SPACING.md,
  },
  barChart: {
    marginVertical: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  emptyChart: {
    alignItems: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
  },
  emptyChartText: {
    ...TYPOGRAPHY.bodySm,
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 21,
  },
  progressSection: { marginTop: SPACING.sm, gap: SPACING.sm },
  progressRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  progressLabel: {
    ...TYPOGRAPHY.caption,
    width: 110,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  progressTrack: {
    flex: 1,
    height: 10,
    backgroundColor: COLORS.borderLight,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
  progressValue: {
    ...TYPOGRAPHY.caption,
    width: 28,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'left',
  },
  updatedAt: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    writingDirection: 'rtl',
  },
});

export default ProfileScreen;
