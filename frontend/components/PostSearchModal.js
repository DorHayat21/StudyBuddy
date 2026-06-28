import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import InputField from './InputField';
import ChipSelector from './ChipSelector';
import PrimaryButton from './PrimaryButton';
import { searchPosts } from '../services/api';
import { COLORS, POST_TYPES, RADIUS, SPACING } from '../constants/theme';

const PostSearchModal = ({ visible, onClose, onResults, myGroups = [] }) => {
  const [filters, setFilters] = useState({
    groupId: '',
    type: '',
    startDate: '',
    endDate: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.groupId.trim()) params.groupId = filters.groupId.trim();
      if (filters.type) params.type = filters.type;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const response = await searchPosts(params);
      if (response.success) {
        onResults?.(response.posts || [], filters);
        onClose?.();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'חיפוש נכשל');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFilters({ groupId: '', type: '', startDate: '', endDate: '' });
    setError('');
  };

  const groupOptions = [
    { value: '', label: 'כל הקבוצות' },
    ...myGroups.map((g) => ({
      value: g.id || g._id,
      label: g.name,
    })),
  ];

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.title}>חיפוש מתקדם בפוסטים</Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.subtitle}>
              סנן לפי קבוצה, סוג פוסט וטווח תאריכים (3 פרמטרים)
            </Text>

            <ChipSelector
              label="קבוצה"
              options={groupOptions}
              value={filters.groupId}
              onChange={(v) => setFilters((f) => ({ ...f, groupId: v }))}
            />

            <InputField
              label="או מזהה קבוצה ידני"
              value={filters.groupId}
              onChangeText={(v) => setFilters((f) => ({ ...f, groupId: v }))}
              placeholder="הדבק מזהה קבוצה..."
            />

            <ChipSelector
              label="סוג פוסט"
              options={[{ value: '', label: 'הכל' }, ...POST_TYPES]}
              value={filters.type}
              onChange={(v) => setFilters((f) => ({ ...f, type: v }))}
            />

            <InputField
              label="מתאריך (YYYY-MM-DD)"
              value={filters.startDate}
              onChangeText={(v) => setFilters((f) => ({ ...f, startDate: v }))}
              placeholder="2025-01-01"
            />

            <InputField
              label="עד תאריך (YYYY-MM-DD)"
              value={filters.endDate}
              onChangeText={(v) => setFilters((f) => ({ ...f, endDate: v }))}
              placeholder="2025-12-31"
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            {loading ? (
              <ActivityIndicator color={COLORS.primary} style={styles.loader} />
            ) : (
              <>
                <PrimaryButton title="חפש" onPress={handleSearch} />
                <PrimaryButton title="אפס" onPress={handleReset} variant="secondary" />
              </>
            )}
          </ScrollView>
        </View>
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
  modal: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    maxHeight: '90%',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.sm,
  },
  closeText: { fontSize: 16, color: COLORS.textSecondary, fontWeight: '700' },
  title: {
    flex: 1,
    fontSize: 18,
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
    marginBottom: SPACING.md,
    lineHeight: 20,
  },
  error: {
    color: COLORS.error,
    textAlign: 'right',
    marginBottom: SPACING.sm,
    writingDirection: 'rtl',
  },
  loader: { marginVertical: SPACING.md },
});

export default PostSearchModal;
