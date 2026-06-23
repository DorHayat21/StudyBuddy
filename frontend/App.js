import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, I18nManager } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import MainNavigator from './navigation/MainNavigator';
import { getUser, clearAuthSession } from './services/authStorage';
import { COLORS, SPACING } from './constants/theme';

const Stack = createNativeStackNavigator();

export default function App() {
  const [user, setUser] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    if (!I18nManager.isRTL) {
      I18nManager.allowRTL(true);
      I18nManager.forceRTL(true);
    }

    const restoreSession = async () => {
      try {
        const storedUser = await getUser();
        if (storedUser) setUser(storedUser);
      } finally {
        setBootstrapping(false);
      }
    };

    restoreSession();
  }, []);

  const handleAuthSuccess = (authenticatedUser) => {
    setUser(authenticatedUser);
  };

  const handleUserUpdate = useCallback((updatedUser) => {
    setUser(updatedUser);
  }, []);

  const handleLogout = async () => {
    await clearAuthSession();
    setUser(null);
  };

  if (bootstrapping) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>טוען...</Text>
      </View>
    );
  }

  if (user) {
    return (
      <SafeAreaProvider>
        <MainNavigator
          user={user}
          onLogout={handleLogout}
          onUserUpdate={handleUserUpdate}
        />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{ headerShown: false, animation: 'slide_from_left' }}
          initialRouteName="Login"
        >
          <Stack.Screen name="Login">
            {(props) => <LoginScreen {...props} onAuthSuccess={handleAuthSuccess} />}
          </Stack.Screen>
          <Stack.Screen name="Register">
            {(props) => <RegisterScreen {...props} onAuthSuccess={handleAuthSuccess} />}
          </Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    fontSize: 18,
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
  },
});
