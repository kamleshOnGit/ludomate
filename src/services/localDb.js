import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const hasWebStorage = () =>
  Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const normalizeKey = (key) => `ludomate:${key}`;

export const localDb = {
  async getItem(key, fallbackValue = null) {
    const storageKey = normalizeKey(key);

    try {
      const rawValue = hasWebStorage() ? window.localStorage.getItem(storageKey) : await AsyncStorage.getItem(storageKey);
      return rawValue ? JSON.parse(rawValue) : fallbackValue;
    } catch (error) {
      return fallbackValue;
    }
  },

  async setItem(key, value) {
    const storageKey = normalizeKey(key);
    const rawValue = JSON.stringify(value);

    if (hasWebStorage()) {
      window.localStorage.setItem(storageKey, rawValue);
      return;
    }

    await AsyncStorage.setItem(storageKey, rawValue);
  },

  async removeItem(key) {
    const storageKey = normalizeKey(key);

    if (hasWebStorage()) {
      window.localStorage.removeItem(storageKey);
      return;
    }

    await AsyncStorage.removeItem(storageKey);
  },
};

export const LOCAL_DB_KEYS = {
  profile: 'profile',
  preferences: 'preferences',
  gameSnapshot: 'game-snapshot',
};
