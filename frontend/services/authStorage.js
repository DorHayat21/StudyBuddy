import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'studybuddy_auth_token';
const USER_KEY = 'studybuddy_user';

const isWeb = Platform.OS === 'web';

const webGet = (key) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const webSet = (key, value) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore quota errors on web */
  }
};

const webRemove = (key) => {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
};

const storageGet = async (key) => {
  if (isWeb) return webGet(key);
  return SecureStore.getItemAsync(key);
};

const storageSet = async (key, value) => {
  if (isWeb) {
    webSet(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
};

const storageRemove = async (key) => {
  if (isWeb) {
    webRemove(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
};

export const saveAuthSession = async (token, user) => {
  await storageSet(TOKEN_KEY, token);
  await storageSet(USER_KEY, JSON.stringify(user));
};

export const saveUser = async (user) => {
  await storageSet(USER_KEY, JSON.stringify(user));
};

export const getToken = async () => storageGet(TOKEN_KEY);

export const getUser = async () => {
  const raw = await storageGet(USER_KEY);
  return raw ? JSON.parse(raw) : null;
};

export const clearAuthSession = async () => {
  await storageRemove(TOKEN_KEY);
  await storageRemove(USER_KEY);
};
