import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const ignore = () => {};
const { AndroidHaptics: android, ImpactFeedbackStyle: impact, NotificationFeedbackType: notification } = Haptics;

const play = (own: Haptics.AndroidHaptics, general: () => Promise<void>) =>
  void (Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(own).catch(general) : general()).catch(ignore);

export const haptics = {
  tap: () => play(android.Context_Click, () => Haptics.impactAsync(impact.Light)),
  check: () => play(android.Toggle_On, () => Haptics.impactAsync(impact.Light)),
  select: () => play(android.Segment_Tick, () => Haptics.selectionAsync()),
  arm: () => play(android.Gesture_Start, () => Haptics.impactAsync(impact.Medium)),
  done: () => play(android.Confirm, () => Haptics.notificationAsync(notification.Success)),
  refuse: () => play(android.Reject, () => Haptics.notificationAsync(notification.Error)),
};
