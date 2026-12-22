import * as Haptics from 'expo-haptics';

const ignore = () => {};

export const haptics = {
  /** Any button. */
  tap: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore),
  /** Something was checked or unchecked. */
  check: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore),
  /** Another value of the same thing: a chip, a day, a step of an amount. */
  select: () => void Haptics.selectionAsync().catch(ignore),
  /** Something longer has come to its end: a timer, a saved recipe. */
  done: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore),
  /** The server refused a change. */
  refuse: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(ignore),
};
