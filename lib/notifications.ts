import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { api } from '@/lib/api';

const TOKEN_KEY = 'push-token';

/** Tells the server where to send what is for the logged-in person. */
export async function registerPhone() {
  const { data: token } = await Notifications.getExpoPushTokenAsync();
  // Saved first, because the server may get the token even when its answer is lost.
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  await api.put('/push_token', { token, platform: Platform.OS });
  return token;
}

/** Before logging out, as long as the server still knows whose phone it is. */
export async function removePushToken() {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (token) await api.delete('/push_token', { token });
}

/** After the session has ended, also without a connection: nothing for the last person may show up here. */
export async function unregisterPhone() {
  if (!(await SecureStore.getItemAsync(TOKEN_KEY))) return;
  await Notifications.unregisterForNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}
