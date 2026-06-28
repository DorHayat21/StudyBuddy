import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import InputField from './InputField';
import PrimaryButton from './PrimaryButton';
import UserAvatar from './UserAvatar';
import { pickProfileImage } from '../utils/imagePicker';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

const EditProfileModal = ({ visible, user, onClose, onSave, saving }) => {
  const [localName, setLocalName] = useState('');
  const [localBio, setLocalBio] = useState('');
  const [localMajor, setLocalMajor] = useState('');
  const [localProfilePicture, setLocalProfilePicture] = useState('');

  const wasOpenRef = useRef(false);

  // Seed local fields ONLY when the modal opens — never while the user is typing.
  useEffect(() => {
    if (visible && !wasOpenRef.current) {
      setLocalName(user?.name || '');
      setLocalBio(user?.bio || '');
      setLocalMajor(user?.major || '');
      setLocalProfilePicture(user?.profilePicture || '');
    }
    wasOpenRef.current = visible;
    // Intentionally omit `user` — re-seeding on every parent profile refresh resets inputs mid-typing.
  }, [visible]);

  const handlePickImage = async () => {
    const result = await pickProfileImage();
    if (!result) return;
    if (result.error) {
      Alert.alert('שגיאה', result.error);
      return;
    }
    setLocalProfilePicture(result.base64);
  };

  const handleSave = () => {
    const trimmedName = localName.trim();
    if (!trimmedName) {
      Alert.alert('שגיאה', 'יש להזין שם');
      return;
    }
    onSave?.({
      name: trimmedName,
      bio: localBio.trim(),
      major: localMajor.trim(),
      profilePicture: localProfilePicture,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <View style={styles.header}>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
              <Text style={styles.title}>✏️ עריכת פרופיל</Text>
            </View>

            <View style={styles.avatarSection}>
              <UserAvatar
                name={localName}
                profilePicture={localProfilePicture}
                size={96}
                style={styles.avatarRing}
              />
              <TouchableOpacity style={styles.changePhotoBtn} onPress={handlePickImage} activeOpacity={0.8}>
                <Text style={styles.changePhotoText}>📷 שנה/י תמונה</Text>
              </TouchableOpacity>
              {localProfilePicture ? (
                <TouchableOpacity onPress={() => setLocalProfilePicture('')} activeOpacity={0.7}>
                  <Text style={styles.removePhoto}>הסר תמונה</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <InputField
              label="שם מלא"
              value={localName}
              onChangeText={setLocalName}
              placeholder="השם שלך"
            />
            <InputField
              label="חוג לימוד"
              value={localMajor}
              onChangeText={setLocalMajor}
              placeholder="למשל: מדעי המחשב, פסיכולוגיה..."
            />
            <InputField
              label="אודות"
              value={localBio}
              onChangeText={setLocalBio}
              placeholder="ספר/י קצת על עצמך..."
              multiline
              numberOfLines={4}
            />

            <PrimaryButton title="שמור פרופיל" onPress={handleSave} loading={saving} />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: SPACING.md,
  },
  scroll: { flexGrow: 1, justifyContent: 'center' },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xxl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.sm,
  },
  closeText: { fontSize: 16, color: COLORS.textSecondary, fontWeight: '700' },
  title: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  avatarRing: {
    borderWidth: 4,
    borderColor: COLORS.primary,
  },
  changePhotoBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.xl,
  },
  changePhotoText: {
    color: COLORS.primary,
    fontWeight: '600',
    fontSize: 14,
    writingDirection: 'rtl',
  },
  removePhoto: {
    color: COLORS.error,
    fontSize: 13,
    fontWeight: '600',
    writingDirection: 'rtl',
  },
});

export default EditProfileModal;
