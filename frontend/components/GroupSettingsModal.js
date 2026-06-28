import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import InputField from './InputField';
import PrimaryButton from './PrimaryButton';
import { validateGroupForm } from '../utils/validation';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

const GroupSettingsModal = ({
  visible,
  group,
  onClose,
  onSave,
  onDelete,
  saving,
  deleting,
}) => {
  const [form, setForm] = useState({ name: '', description: '', category: '' });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (group && visible) {
      setForm({
        name: group.name || '',
        description: group.description || '',
        category: group.category || '',
      });
      setErrors({});
    }
  }, [group, visible]);

  const handleSave = () => {
    const validationErrors = validateGroupForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;
    onSave?.(form);
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <View style={styles.header}>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
              <Text style={styles.title}>⚙️ הגדרות קבוצה</Text>
            </View>
            <Text style={styles.subtitle}>
              ערוך/י את פרטי הקבוצה. רק מנהל/ת הקבוצה יכול/ה לבצע שינויים אלו.
            </Text>

            <InputField
              label="שם הקבוצה"
              value={form.name}
              onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
              placeholder="שם הקבוצה"
              error={errors.name}
            />
            <InputField
              label="תיאור"
              value={form.description}
              onChangeText={(v) => setForm((f) => ({ ...f, description: v }))}
              placeholder="תאר את הקבוצה..."
              multiline
              numberOfLines={3}
            />
            <InputField
              label="קטגוריה"
              value={form.category}
              onChangeText={(v) => setForm((f) => ({ ...f, category: v }))}
              placeholder="למשל: מתמטיקה, מדעי המחשב..."
              error={errors.category}
            />

            {saving ? (
              <ActivityIndicator color={COLORS.primary} style={styles.loader} />
            ) : (
              <PrimaryButton title="שמור שינויים" onPress={handleSave} />
            )}

            <View style={styles.dangerZone}>
              <Text style={styles.dangerTitle}>אזור מסוכן</Text>
              <Text style={styles.dangerHint}>
                מחיקת הקבוצה תמחק גם את כל הפוסטים והתגובות שלה לצמיתות.
              </Text>
              <PrimaryButton
                title="מחק קבוצה"
                onPress={onDelete}
                loading={deleting}
                variant="secondary"
                style={styles.deleteBtn}
              />
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: SPACING.md,
  },
  scroll: { flexGrow: 1, justifyContent: 'center' },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.sm,
  },
  closeText: { fontSize: 16, color: COLORS.textSecondary, fontWeight: '700' },
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 21,
    marginBottom: SPACING.lg,
  },
  loader: { marginVertical: SPACING.md },
  dangerZone: {
    marginTop: SPACING.lg,
    paddingTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  dangerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.error,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.xs,
  },
  dangerHint: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 19,
    marginBottom: SPACING.md,
  },
  deleteBtn: { borderColor: COLORS.error },
});

export default GroupSettingsModal;
