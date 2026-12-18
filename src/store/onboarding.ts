import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'chronoai:onboarded';

export async function hasOnboarded(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEY)) === '1';
  } catch {
    return true; // never trap someone on the welcome screen
  }
}

export function markOnboarded() {
  AsyncStorage.setItem(KEY, '1').catch(() => {});
}
