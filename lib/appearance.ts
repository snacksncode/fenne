import * as SecureStore from 'expo-secure-store';
import { Appearance } from 'react-native';

/** `auto` follows the phone. */
export type AppearanceChoice = 'auto' | 'light' | 'dark';

const KEY = 'appearance';

/** Kept on this phone. Read at once, so that the first screen already has the right colors. */
export const savedAppearance = () => (SecureStore.getItem(KEY) as AppearanceChoice | null) ?? 'auto';

export function chooseAppearance(choice: AppearanceChoice) {
  SecureStore.setItem(KEY, choice);
  Appearance.setColorScheme(choice);
}

if (savedAppearance() !== 'auto') Appearance.setColorScheme(savedAppearance());
