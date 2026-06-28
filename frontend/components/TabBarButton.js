import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { COLORS, FONT_FAMILY, webTransition } from '../constants/theme';

const TabBarButton = ({ label, Icon, isActive, onPress }) => {
  const [hovered, setHovered] = useState(false);
  const iconColor = isActive ? COLORS.primary : COLORS.textSecondary;

  return (
    <TouchableOpacity
      style={[styles.tab, isActive && styles.tabActive]}
      onPress={onPress}
      activeOpacity={0.88}
      onMouseEnter={Platform.OS === 'web' ? () => setHovered(true) : undefined}
      onMouseLeave={Platform.OS === 'web' ? () => setHovered(false) : undefined}
    >
      <View
        style={[
          styles.iconWrap,
          hovered && Platform.OS === 'web' && styles.iconWrapHovered,
        ]}
      >
        <Icon
          size={24}
          strokeWidth={2}
          color={iconColor}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </View>
      <Text style={[styles.label, isActive && styles.labelActive]}>{label}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 14,
    ...webTransition(),
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  tabActive: {
    backgroundColor: 'rgba(151, 231, 245, 0.12)',
  },
  iconWrap: {
    marginBottom: 7,
    ...webTransition({ transitionProperty: 'transform, opacity' }),
  },
  iconWrapHovered: {
    transform: [{ scale: 1.03 }],
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
    fontFamily: FONT_FAMILY,
    ...webTransition({ transitionProperty: 'color' }),
  },
  labelActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
});

export default TabBarButton;
