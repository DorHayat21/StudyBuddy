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
import UserAvatar from '../components/UserAvatar';
import EditProfileModal from '../components/EditProfileModal';
import PrimaryButton from '../components/PrimaryButton';
import { fetchCurrentUser, updateProfile, fetchProfileStats } from '../services/api';
import { saveUser } from '../services/authStorage';
import { formatRelativeTimeHebrew } from '../utils/time';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

const CHART_CONFIG = {
  backgroundColor: COLORS.white,
  backgroundGradientFrom: COLORS.white,
  backgroundGradientTo: COLORS.white,
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(24, 119, 242, ${opacity})`,
  labelColor: (opacity = 1) => `rgba(15, 23, 42, ${opacity})`,
  barPercentage: 0.65,
  propsForBackgroundLines: { stroke: COLORS.borderLight },
  propsForLabels: { fontSize: 11, fontWeight: '700' },
};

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

  const { postsCreated, likesReceived, commentsAuthored } = stats;
  const hasData = postsCreated + likesReceived + commentsAuthored > 0;
  const maxVal = Math.max(postsCreated, likesReceived, commentsAuthored, 1);

  return (
    <View style={styles.analyticsCard}>
      <Text style={styles.analyticsTitle}>📊 ההשפעה האקדמית שלי</Text>
      <Text style={styles.analyticsSubtitle}>סיכום הפעילות שלך ב-StudyBuddy</Text>

      <View style={styles.statPills}>
        <View style={[styles.statPill, { backgroundColor: '#DBEAFE' }]}>
          <Text style={[styles.statPillValue, { color: COLORS.primary }]}>{postsCreated}</Text>
          <Text style={styles.statPillLabel}>פוסטים</Text>
        </View>
        <View style={[styles.statPill, { backgroundColor: '#EDE9FE' }]}>
          <Text style={[styles.statPillValue, { color: COLORS.purple }]}>{likesReceived}</Text>
          <Text style={styles.statPillLabel}>לייקים</Text>
        </View>
        <View style={[styles.statPill, { backgroundColor: '#D1FAE5' }]}>
          <Text style={[styles.statPillValue, { color: COLORS.emerald }]}>{commentsAuthored}</Text>
          <Text style={styles.statPillLabel}>תגובות</Text>
        </View>
      </View>

      {hasData ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <BarChart
            data={{
              labels: ['הפוסטים שלי', 'לייקים שצברתי', 'תגובות שרשמתי'],
              datasets: [{ data: [postsCreated, likesReceived, commentsAuthored] }],
            }}
            width={Math.max(chartWidth - SPACING.md * 2, 320)}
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
          <Text style={styles.emptyChartEmoji}>🚀</Text>
          <Text style={styles.emptyChartText}>
            עדיין אין נתונים — פרסם/י פוסט ראשון והתחיל/י לצבור השפעה!
          </Text>
        </View>
      )}

      {hasData ? (
        <View style={styles.progressSection}>
          {[
            { label: 'הפוסטים שלי', value: postsCreated, color: COLORS.primary },
            { label: 'לייקים שצברתי', value: likesReceived, color: COLORS.purple },
            { label: 'תגובות שרשמתי', value: commentsAuthored, color: COLORS.emerald },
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
      <View style={styles.hero}>
        <View style={styles.heroGradient}>
          <Text style={styles.heroTitle}>הפרופיל שלי 🎓</Text>
          <Text style={styles.heroSubtitle}>StudyBuddy — הרשת החברתית האקדמית שלך</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            <UserAvatar
              name={profile?.name}
              profilePicture={profile?.profilePicture}
              size={108}
              style={styles.avatar}
            />
          </View>

          <Text style={styles.name}>{profile?.name || 'משתמש'}</Text>
          {profile?.major ? (
            <View style={styles.majorBadge}>
              <Text style={styles.majorText}>📚 {profile.major}</Text>
            </View>
          ) : (
            <Text style={styles.noMajor}>הוסף/י חוג לימוד בעריכת הפרופיל</Text>
          )}

          <Text style={styles.email}>{profile?.email}</Text>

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

          <PrimaryButton title="✏️ ערוך פרופיל" onPress={() => setEditOpen(true)} />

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
  hero: {
    backgroundColor: COLORS.primary,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl + 40,
    paddingHorizontal: SPACING.md,
  },
  heroGradient: { alignItems: 'center' },
  heroTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.white,
    writingDirection: 'rtl',
    marginBottom: SPACING.xs,
  },
  heroSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
    writingDirection: 'rtl',
    textAlign: 'center',
  },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    marginTop: -40,
  },
  profileCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  avatarWrap: { marginTop: -60, marginBottom: SPACING.md },
  avatar: {
    borderWidth: 5,
    borderColor: COLORS.white,
    ...SHADOW.card,
  },
  name: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.royalBlue,
    writingDirection: 'rtl',
    marginBottom: SPACING.sm,
  },
  majorBadge: {
    backgroundColor: COLORS.groupBadgeBg,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    marginBottom: SPACING.sm,
  },
  majorText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.purple,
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
    marginBottom: SPACING.md,
    writingDirection: 'rtl',
  },
  bioBox: {
    width: '100%',
    backgroundColor: COLORS.backgroundAlt,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  bioLabel: {
    fontSize: 12,
    fontWeight: '800',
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
  logoutBtn: { marginTop: SPACING.sm, paddingVertical: SPACING.sm },
  logoutText: {
    color: COLORS.error,
    fontWeight: '700',
    fontSize: 14,
    writingDirection: 'rtl',
  },
  analyticsCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  analyticsTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.royalBlue,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.xs,
  },
  analyticsSubtitle: {
    fontSize: 13,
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
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    alignItems: 'center',
  },
  statPillValue: { fontSize: 22, fontWeight: '900' },
  statPillLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
    marginTop: 2,
  },
  chartLoading: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    marginTop: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chartLoadingText: {
    marginTop: SPACING.sm,
    fontSize: 13,
    color: COLORS.textSecondary,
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
    backgroundColor: COLORS.backgroundAlt,
    borderRadius: RADIUS.md,
  },
  emptyChartEmoji: { fontSize: 36, marginBottom: SPACING.sm },
  emptyChartText: {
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
    width: 28,
    fontSize: 13,
    fontWeight: '900',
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
