import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const ignore = () => {};
const { AndroidHaptics: android, ImpactFeedbackStyle: impact, NotificationFeedbackType: notification } = Haptics;

/** Android has its own feedback for every kind of touch. An older one does not know some of them and gets the general one. */
const play = (own: Haptics.AndroidHaptics, general: () => Promise<void>) =>
  void (Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(own).catch(general) : general()).catch(ignore);

export const haptics = {
  /** Any button. */
  tap: () => play(android.Context_Click, () => Haptics.impactAsync(impact.Light)),
  /** Something was checked or unchecked. */
  check: () => play(android.Toggle_On, () => Haptics.impactAsync(impact.Light)),
  /** Another value of the same thing: a chip, a day, a step of an amount. */
  select: () => play(android.Segment_Tick, () => Haptics.selectionAsync()),
  /** Letting go now does it: a row has been swiped far enough, or is not any more. */
  arm: () => play(android.Gesture_Start, () => Haptics.impactAsync(impact.Medium)),
  /** Something longer has come to its end: a timer, a saved recipe, the last thing on the List. */
  done: () => play(android.Confirm, () => Haptics.notificationAsync(notification.Success)),
  /** The server refused a change. */
  refuse: () => play(android.Reject, () => Haptics.notificationAsync(notification.Error)),
};
