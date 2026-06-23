import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import InputField from './InputField';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';
import { ATTACHMENT_TYPES } from '../utils/attachments';

const AttachmentPicker = ({ attachmentUrl, attachmentType, onChange, onClear }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedType, setSelectedType] = useState(attachmentType || '');
  const [urlInput, setUrlInput] = useState(attachmentUrl || '');

  const openType = (type) => {
    setSelectedType(type);
    setUrlInput(attachmentUrl && attachmentType === type ? attachmentUrl : '');
    setMenuOpen(false);
  };

  const handleSave = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    onChange?.({ attachmentUrl: trimmed, attachmentType: selectedType });
    setSelectedType('');
    setUrlInput('');
  };

  const handleRemove = () => {
    onClear?.();
    setSelectedType('');
    setUrlInput('');
  };

  const activeMeta = attachmentType ? ATTACHMENT_TYPES[attachmentType] : null;

  return (
    <View style={styles.wrap}>
      {attachmentUrl ? (
        <View style={styles.attached}>
          <View style={styles.attachedInfo}>
            <Text style={styles.attachedIcon}>{activeMeta?.icon || '📎'}</Text>
            <View style={styles.attachedText}>
              <Text style={styles.attachedLabel}>
                {activeMeta?.label || 'קובץ מצורף'}
              </Text>
              <Text style={styles.attachedUrl} numberOfLines={1}>
                {attachmentUrl}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={handleRemove} style={styles.removeBtn}>
            <Text style={styles.removeText}>הסר</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setMenuOpen(true)}
          activeOpacity={0.85}
        >
          <Text style={styles.addBtnText}>צרף קבצים +</Text>
        </TouchableOpacity>
      )}

      <Modal visible={menuOpen} transparent animationType="fade">
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => setMenuOpen(false)}
        >
          <View style={styles.menu}>
            <Text style={styles.menuTitle}>בחר סוג קובץ</Text>
            {Object.values(ATTACHMENT_TYPES).map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={styles.menuItem}
                onPress={() => openType(opt.value)}
              >
                <Text style={styles.menuIcon}>{opt.icon}</Text>
                <Text style={styles.menuLabel}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={!!selectedType && !attachmentUrl} transparent animationType="slide">
        <View style={styles.overlay}>
          <ScrollView contentContainerStyle={styles.inputModalScroll}>
            <View style={styles.inputModal}>
              <Text style={styles.menuTitle}>
                {ATTACHMENT_TYPES[selectedType]?.icon}{' '}
                {ATTACHMENT_TYPES[selectedType]?.label}
              </Text>
              <InputField
                label="הדבק כתובת URL"
                value={urlInput}
                onChangeText={setUrlInput}
                placeholder={ATTACHMENT_TYPES[selectedType]?.placeholder}
              />
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>צרף</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setSelectedType('');
                  setUrlInput('');
                }}
              >
                <Text style={styles.cancelText}>ביטול</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginBottom: SPACING.md },
  addBtn: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#F8FBFF',
  },
  addBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
    writingDirection: 'rtl',
  },
  attached: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  attachedInfo: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flex: 1,
  },
  attachedIcon: { fontSize: 22, marginLeft: SPACING.sm },
  attachedText: { flex: 1 },
  attachedLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  attachedUrl: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2,
  },
  removeBtn: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
  },
  removeText: {
    color: COLORS.error,
    fontWeight: '700',
    fontSize: 13,
    writingDirection: 'rtl',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: SPACING.md,
  },
  menu: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.md,
  },
  menuItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuIcon: { fontSize: 22, marginLeft: SPACING.md },
  menuLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    writingDirection: 'rtl',
  },
  inputModalScroll: { flexGrow: 1, justifyContent: 'center' },
  inputModal: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  saveBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 16,
    writingDirection: 'rtl',
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  cancelText: {
    color: COLORS.textSecondary,
    fontWeight: '600',
    writingDirection: 'rtl',
  },
});

export default AttachmentPicker;
