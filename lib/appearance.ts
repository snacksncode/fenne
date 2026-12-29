import * as SecureStore from 'expo-secure-store';
import { Appearance } from 'react-native';

type AppearanceChoice = 'auto' | 'light' | 'dark';

const KEY = 'appearance';

export const savedAppearance = () => (SecureStore.getItem(KEY) as AppearanceChoice | null) ?? 'auto';

export function chooseAppearance(choice: AppearanceChoice) {
  SecureStore.setItem(KEY, choice);
  Appearance.setColorScheme(choice);
}

if (savedAppearance() !== 'auto') Appearance.setColorScheme(savedAppearance());
