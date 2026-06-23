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
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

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
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.logo}>StudyBuddy</Text>
          <Text style={styles.tagline}>הרשת החברתית לסטודנטים</Text>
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
    backgroundColor: COLORS.primary,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  logo: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 16,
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
  linkRow: {
    marginTop: SPACING.lg,
    alignItems: 'center',
  },
  linkText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
  },
  linkHighlight: {
    color: COLORS.primary,
    fontWeight: '700',
  },
});

export default LoginScreen;
