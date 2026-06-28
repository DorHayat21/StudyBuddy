import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { COLORS, FONT_FAMILY, RADIUS, SHADOW, SPACING, webTransition } from '../constants/theme';

const PrimaryButton = ({
  title,
  onPress,
  loading = false,
  variant = 'primary',
  style,
}) => {
  const isSecondary = variant === 'secondary';
  const isSuccess = variant === 'success';
  const isDanger = variant === 'danger';

  const buttonStyle = [
    styles.button,
    isSecondary && styles.buttonSecondary,
    isSuccess && styles.buttonSuccess,
    isDanger && styles.buttonDanger,
    !isSecondary && !isSuccess && !isDanger && styles.buttonPrimary,
    loading && styles.buttonDisabled,
    style,
  ];

  const textStyle = [
    styles.text,
    isSecondary && styles.textSecondary,
    isDanger && styles.textDanger,
    (!isSecondary && !isDanger) && styles.textPrimary,
  ];

  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.88}
    >
      {loading ? (
        <ActivityIndicator
          color={isSecondary || isDanger ? COLORS.primary : COLORS.white}
        />
      ) : (
        <Text style={textStyle}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: RADIUS.lg,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
    minHeight: 46,
    ...webTransition(),
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  buttonPrimary: {
    backgroundColor: COLORS.primary,
    ...SHADOW.button,
  },
  buttonSecondary: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  buttonSuccess: {
    backgroundColor: COLORS.success,
    ...SHADOW.button,
  },
  buttonDanger: {
    backgroundColor: COLORS.errorLight,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  text: {
    fontSize: 15,
    fontWeight: '600',
    writingDirection: 'rtl',
    fontFamily: FONT_FAMILY,
  },
  textPrimary: {
    color: COLORS.white,
  },
  textSecondary: {
    color: COLORS.primary,
  },
  textDanger: {
    color: COLORS.error,
  },
});

export default PrimaryButton;
