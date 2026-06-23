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
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

const RegisterScreen = ({ navigation, onAuthSuccess }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.logo}>StudyBuddy</Text>
          <Text style={styles.tagline}>הצטרף לקהילת הסטודנטים</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>הרשמה</Text>
          <Text style={styles.subtitle}>צור חשבון והתחל ללמוד, לשתף ולהקים קבוצות</Text>

          <InputField
            label="שם מלא"
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
            }}
            placeholder="הזן את שמך המלא"
            error={errors.name}
            autoCapitalize="words"
          />

          <InputField
            label="אימייל"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
            }}
            placeholder="הזן כתובת אימייל"
            error={errors.email}
            keyboardType="email-address"
          />

          <InputField
            label="סיסמה"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
            }}
            placeholder="בחר סיסמה (לפחות 6 תווים)"
            error={errors.password}
            secureTextEntry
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
  flex: { flex: 1, backgroundColor: COLORS.primary },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
    paddingVertical: SPACING.xl,
  },
  header: { alignItems: 'center', marginBottom: SPACING.lg },
  logo: { fontSize: 32, fontWeight: '800', color: COLORS.white, letterSpacing: 0.5 },
  tagline: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.9)',
    marginTop: SPACING.sm,
    writingDirection: 'rtl',
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: SPACING.lg,
    lineHeight: 22,
  },
  linkRow: { marginTop: SPACING.lg, alignItems: 'center' },
  linkText: { fontSize: 15, color: COLORS.textSecondary, writingDirection: 'rtl' },
  linkHighlight: { color: COLORS.primary, fontWeight: '700' },
});

export default RegisterScreen;
