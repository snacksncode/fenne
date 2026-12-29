import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { api } from '@/lib/api';

const TOKEN_KEY = 'push-token';

export async function registerPhone() {
  const { data: token } = await Notifications.getExpoPushTokenAsync();
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  await api.put('/push_token', { token, platform: Platform.OS });
  return token;
}

export async function removePushToken() {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (token) await api.delete('/push_token', { token });
}

export async function unregisterPhone() {
  if (!(await SecureStore.getItemAsync(TOKEN_KEY))) return;
  await Notifications.unregisterForNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}
