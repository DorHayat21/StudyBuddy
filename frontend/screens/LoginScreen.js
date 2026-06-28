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
import { loginUser } from '../services/api';
import { saveAuthSession } from '../services/authStorage';
import { validateLoginForm } from '../utils/validation';
import { COLORS, FONT_FAMILY, RADIUS, SHADOW, SPACING } from '../constants/theme';

const LoginScreen = ({ navigation, onAuthSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const validationErrors = validateLoginForm({ email, password });
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setLoading(true);
    try {
      const response = await loginUser({
        email: email.trim(),
        password,
      });

      if (response.success && response.token) {
        await saveAuthSession(response.token, response.user);
        Alert.alert('ברוך הבא!', `שלום ${response.user.name}`);
        onAuthSuccess?.(response.user);
      } else {
        Alert.alert('שגיאה', response.message || 'התחברות נכשלה');
      }
    } catch (error) {
      const message =
        error.response?.data?.message || 'לא ניתן להתחבר לשרת. בדוק את החיבור.';
      Alert.alert('שגיאה', message);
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
          <Text style={styles.title}>התחברות</Text>
          <Text style={styles.subtitle}>התחבר לחשבון שלך והמשך ללמוד ביחד</Text>

          <InputField
            label="אימייל"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
            }}
            placeholder="הזן את כתובת האימייל שלך"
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
            placeholder="הזן את הסיסמה שלך"
            error={errors.password}
            secureTextEntry
          />

          <PrimaryButton title="התחבר" onPress={handleLogin} loading={loading} />

          <TouchableOpacity
            style={styles.linkRow}
            onPress={() => navigation.navigate('Register')}
          >
            <Text style={styles.linkText}>
              אין לך חשבון? <Text style={styles.linkHighlight}>הירשם עכשיו</Text>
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
  linkRow: {
    marginTop: SPACING.lg,
    alignItems: 'center',
  },
  linkText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
    fontFamily: FONT_FAMILY,
  },
  linkHighlight: {
    color: COLORS.secondary,
    fontWeight: '700',
  },
});

export default LoginScreen;
