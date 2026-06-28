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
import ChipSelector from './ChipSelector';
import AttachmentPicker from './AttachmentPicker';
import PrimaryButton from './PrimaryButton';
import { validatePostForm } from '../utils/validation';
import { COLORS, POST_TYPES, RADIUS, SPACING } from '../constants/theme';

const EditPostModal = ({ visible, post, onClose, onSave, saving }) => {
  const [form, setForm] = useState({
    title: '',
    content: '',
    type: 'question',
    attachmentUrl: '',
    attachmentType: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (post && visible) {
      setForm({
        title: post.title || '',
        content: post.content || '',
        type: post.type || 'question',
        attachmentUrl: post.attachmentUrl || post.videoUrl || post.linkUrl || '',
        attachmentType: post.attachmentType || '',
      });
      setErrors({});
    }
  }, [post, visible]);

  const handleSubmit = () => {
    const validationErrors = validatePostForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;
    onSave?.(form);
  };

  if (!post) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.card}>
            <View style={styles.header}>
              <TouchableOpacity onPress={onClose}>
                <Text style={styles.close}>✕</Text>
              </TouchableOpacity>
              <Text style={styles.title}>ערוך פוסט</Text>
            </View>

            <InputField
              label="כותרת"
              value={form.title}
              onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
              error={errors.title}
            />
            <InputField
              label="תוכן"
              value={form.content}
              onChangeText={(v) => setForm((f) => ({ ...f, content: v }))}
              multiline
              numberOfLines={4}
              error={errors.content}
            />
            <ChipSelector
              label="סוג פוסט"
              options={POST_TYPES}
              value={form.type}
              onChange={(v) => setForm((f) => ({ ...f, type: v }))}
              error={errors.type}
            />
            <AttachmentPicker
              attachmentUrl={form.attachmentUrl}
              attachmentType={form.attachmentType}
              onChange={({ attachmentUrl, attachmentType }) =>
                setForm((f) => ({ ...f, attachmentUrl, attachmentType }))
              }
              onClear={() =>
                setForm((f) => ({ ...f, attachmentUrl: '', attachmentType: '' }))
              }
            />

            {saving ? (
              <ActivityIndicator color={COLORS.primary} style={styles.loader} />
            ) : (
              <>
                <PrimaryButton title="שמור שינויים" onPress={handleSubmit} />
                <PrimaryButton title="ביטול" onPress={onClose} variant="secondary" />
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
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
    marginBottom: SPACING.md,
  },
  close: {
    fontSize: 18,
    color: COLORS.textSecondary,
    fontWeight: '700',
    marginLeft: SPACING.sm,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  loader: { marginVertical: SPACING.md },
});

export default EditPostModal;
