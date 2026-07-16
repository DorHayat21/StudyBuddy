import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import InputField from '../components/InputField';
import PrimaryButton from '../components/PrimaryButton';
import { registerUser } from '../services/api';
import { saveAuthSession } from '../services/authStorage';
import { validateRegisterForm } from '../utils/validation';
import { COLORS, FONT_FAMILY, RADIUS, SHADOW, SPACING } from '../constants/theme';

const RegisterScreen = ({ navigation, onAuthSuccess }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [major, setMajor] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const validationErrors = validateRegisterForm({ name, email, password });
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) return;

    setLoading(true);
    try {
      const response = await registerUser({
        name: name.trim(),
        email: email.trim(),
        password,
        major: major.trim(),
      });

      if (response.success && response.token) {
        await saveAuthSession(response.token, response.user);
        Alert.alert('הצלחה!', 'החשבון נוצר בהצלחה. ברוך הבא ל-StudyBuddy!');
        onAuthSuccess?.(response.user);
      } else {
        Alert.alert('שגיאה', response.message || 'ההרשמה נכשלה');
      }
    } catch (error) {
      Alert.alert('שגיאה', error.response?.data?.message || 'לא ניתן להתחבר לשרת. בדוק את החיבור.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoPlaceholder}>
          <Text style={styles.logoMark}>SB</Text>
          <Text style={styles.logoName}>StudyBuddy</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>הרשמה</Text>
          <Text style={styles.subtitle}>צור חשבון והתחל ללמוד, לשתף ולהקים קבוצות</Text>

          <InputField
            label="שם מלא"
            value={name}
            onChangeText={(v) => {
              setName(v);
              if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
            }}
            placeholder="הזן את שמך המלא"
            error={errors.name}
            autoCapitalize="words"
          />

          <InputField
            label="אימייל"
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
            }}
            placeholder="הזן כתובת אימייל"
            error={errors.email}
            keyboardType="email-address"
          />

          <InputField
            label="סיסמה"
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
            }}
            placeholder="בחר סיסמה (לפחות 6 תווים)"
            error={errors.password}
            secureTextEntry
          />

          <InputField
            label="חוג לימוד"
            value={major}
            onChangeText={setMajor}
            placeholder="למשל: מדעי המחשב, פסיכולוגיה..."
          />

          <PrimaryButton title="צור חשבון" onPress={handleRegister} loading={loading} />

          <TouchableOpacity style={styles.linkRow} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.linkText}>
              כבר יש לך חשבון? <Text style={styles.linkHighlight}>התחבר</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.background,
    ...(Platform.OS === 'web'
      ? {
          backgroundImage:
            'linear-gradient(160deg, #F7FAFC 0%, rgba(151, 231, 245, 0.18) 50%, #F5F8FB 100%)',
        }
      : {}),
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
    paddingVertical: SPACING.xxl,
  },
  logoPlaceholder: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  logoMark: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 56,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
    fontFamily: FONT_FAMILY,
  },
  logoName: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
    fontFamily: FONT_FAMILY,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.xs,
    fontFamily: FONT_FAMILY,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.lg,
    lineHeight: 22,
    fontFamily: FONT_FAMILY,
  },
  linkRow: { marginTop: SPACING.lg, alignItems: 'center' },
  linkText: { fontSize: 15, color: COLORS.textSecondary, writingDirection: 'rtl', fontFamily: FONT_FAMILY },
  linkHighlight: { color: COLORS.secondary, fontWeight: '700' },
});

export default RegisterScreen;
