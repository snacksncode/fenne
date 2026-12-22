import * as Haptics from 'expo-haptics';

const ignore = () => {};

export const haptics = {
  /** Any button. */
  tap: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore),
  /** Something was checked or unchecked. */
  check: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(ignore),
  /** Another value of the same thing: a chip, a day, a step of an amount. */
  select: () => void Haptics.selectionAsync().catch(ignore),
  /** The server refused a change. */
  refuse: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(ignore),
};
