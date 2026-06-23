import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

const RoleSelector = ({ value, onChange, error }) => {
  const roles = [
    { key: 'student', label: 'סטודנט' },
    { key: 'group_manager', label: 'מנהל קבוצה' },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.label}>תפקיד</Text>
      <View style={styles.row}>
        {roles.map((role) => {
          const selected = value === role.key;
          return (
            <TouchableOpacity
              key={role.key}
              style={[styles.option, selected && styles.optionSelected]}
              onPress={() => onChange(role.key)}
              activeOpacity={0.85}
            >
              <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                {role.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  row: {
    flexDirection: 'row-reverse',
    gap: SPACING.sm,
  },
  option: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  optionSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#E7F3FF',
  },
  optionText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
  },
  optionTextSelected: {
    color: COLORS.primary,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 13,
    marginTop: SPACING.xs,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});

export default RoleSelector;
