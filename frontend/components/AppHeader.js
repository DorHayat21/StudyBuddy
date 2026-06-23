import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import UserAvatar from './UserAvatar';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

const AppHeader = ({
  title,
  user,
  userName,
  onLogout,
  onBack,
  onSearchPress,
  onSettingsPress,
  onOpenProfile,
  compact = false,
}) => {
  const displayName = user?.name || userName;

  return (
    <View style={[styles.header, compact && styles.headerCompact]}>
      <View style={styles.left}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
            <Text style={styles.backText}>→ חזרה</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.logo}>StudyBuddy 🎓</Text>
        )}
      </View>

      {title ? (
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      ) : (
        <View style={styles.titleSpacer} />
      )}

      <View style={styles.right}>
        {onOpenProfile && user ? (
          <TouchableOpacity onPress={onOpenProfile} style={styles.profileBtn} activeOpacity={0.8}>
            <UserAvatar
              name={displayName}
              profilePicture={user.profilePicture}
              size={34}
            />
          </TouchableOpacity>
        ) : null}
        {onSettingsPress ? (
          <TouchableOpacity onPress={onSettingsPress} style={styles.iconBtn} activeOpacity={0.7}>
            <Text style={styles.iconEmoji}>⚙️</Text>
          </TouchableOpacity>
        ) : null}
        {onSearchPress ? (
          <TouchableOpacity onPress={onSearchPress} style={styles.iconBtn} activeOpacity={0.7}>
            <Text style={styles.iconEmoji}>🔍</Text>
          </TouchableOpacity>
        ) : null}
        {onLogout ? (
          <TouchableOpacity onPress={onLogout} style={styles.logoutBtn} activeOpacity={0.7}>
            <Text style={styles.logoutText}>יציאה</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.headerBg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    ...SHADOW.card,
  },
  headerCompact: {
    paddingVertical: SPACING.sm + 2,
  },
  left: { minWidth: 100 },
  logo: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    writingDirection: 'rtl',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: SPACING.xs,
  },
  titleSpacer: { flex: 1 },
  right: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: SPACING.sm,
    minWidth: 100,
    justifyContent: 'flex-start',
  },
  profileBtn: {
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.primary,
    padding: 1,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.searchBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconEmoji: { fontSize: 16 },
  logoutBtn: {
    backgroundColor: COLORS.backgroundAlt,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
  },
  backBtn: { paddingVertical: 4 },
  backText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
    writingDirection: 'rtl',
  },
});

export default AppHeader;
