import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import UserAvatar from './UserAvatar';
import { STUDYBUDDY_LOGO_ICON } from '../constants/branding';
import { COLORS, FONT_FAMILY, RADIUS, SPACING } from '../constants/theme';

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
  const showLogo = !onBack;

  return (
    <View style={[styles.header, compact && styles.headerCompact]}>
      {showLogo ? (
        <View style={styles.brandSection}>
          <Image
            source={STUDYBUDDY_LOGO_ICON}
            style={styles.brandIcon}
            resizeMode="contain"
            accessibilityLabel="StudyBuddy"
          />
          <Text style={styles.brandText}>StudyBuddy</Text>
        </View>
      ) : (
        <View style={styles.detailSection}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
            <Text style={styles.backText}>חזרה</Text>
          </TouchableOpacity>
          {title ? (
            <Text style={styles.detailTitle} numberOfLines={1}>
              {title}
            </Text>
          ) : null}
        </View>
      )}

      {onSearchPress ? (
        <TouchableOpacity
          style={styles.searchSlot}
          onPress={onSearchPress}
          activeOpacity={0.85}
        >
          <Text style={styles.searchIcon}>⌕</Text>
          <Text style={styles.searchPlaceholder}>חיפוש בפוסטים...</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.searchSpacer} />
      )}

      <View style={styles.actionsSection}>
        {onOpenProfile && user ? (
          <TouchableOpacity onPress={onOpenProfile} style={styles.profileBtn} activeOpacity={0.8}>
            <UserAvatar
              name={displayName}
              profilePicture={user.profilePicture}
              size={34}
              style={styles.headerAvatar}
            />
          </TouchableOpacity>
        ) : null}
        {onSettingsPress ? (
          <TouchableOpacity onPress={onSettingsPress} style={styles.ghostBtn} activeOpacity={0.7}>
            <Text style={styles.ghostBtnText}>הגדרות</Text>
          </TouchableOpacity>
        ) : null}
        {onLogout ? (
          <TouchableOpacity onPress={onLogout} style={styles.ghostBtn} activeOpacity={0.7}>
            <Text style={styles.ghostBtnText}>יציאה</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.headerBg,
    paddingVertical: 14,
    paddingHorizontal: 24,
    minHeight: 72,
    width: '100%',
    gap: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  headerCompact: {
    minHeight: 70,
    paddingVertical: 12,
  },
  brandSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexShrink: 0,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
  },
  brandText: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: 0.2,
    fontFamily: FONT_FAMILY,
  },
  detailSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexShrink: 1,
    maxWidth: '40%',
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
    writingDirection: 'rtl',
    flexShrink: 1,
    fontFamily: FONT_FAMILY,
  },
  searchSlot: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    gap: SPACING.sm,
    maxWidth: 420,
    minWidth: 120,
  },
  searchSpacer: {
    flex: 1,
  },
  searchIcon: {
    fontSize: 18,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'right',
    writingDirection: 'rtl',
    fontFamily: FONT_FAMILY,
  },
  actionsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexShrink: 0,
  },
  profileBtn: {
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
    padding: 1,
  },
  headerAvatar: {
    borderColor: 'transparent',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  ghostBtn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  ghostBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
    writingDirection: 'rtl',
    fontFamily: FONT_FAMILY,
  },
  backBtn: { paddingVertical: 4 },
  backText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.cyan,
    writingDirection: 'rtl',
    fontFamily: FONT_FAMILY,
  },
});

export default AppHeader;
