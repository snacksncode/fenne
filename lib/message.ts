import { usePathname } from 'expo-router';
import { atom, getDefaultStore, useAtomValue } from 'jotai';
import { useLayoutEffect } from 'react';
import { AccessibilityInfo } from 'react-native';
import { errorMessage, type AnyT } from '@/i18n/error-messages';
import { ApiError } from '@/lib/errors';

type Message = {
  text: string;
  /** Adds "Cofnij". Give it `mutateAsync`, so that a failure can be shown. */
  undo?: () => unknown;
  /** The screen the person is just being taken to. Without it, the message belongs to the current one. */
  path?: string;
  /** Goes away by itself when the connection is back. */
  isOffline?: boolean;
  /** Waits until the screen is left. Only for what cannot be found again otherwise. */
  stays?: boolean;
};

const VISIBLE_FOR = 5000;

const messageAtom = atom<Message | null>(null);
const store = getDefaultStore();

/**
 * Says what has just happened, in the bar at the bottom, for five seconds. Only for what is hard to
 * make again, like a deleted recipe, and for what failed. Everything else is seen on the screen itself.
 */
export function showMessage(message: Message) {
  store.set(messageAtom, message);
  if (message.stays) return;
  setTimeout(async () => {
    // A screen reader needs more time to get to the button.
    if (await AccessibilityInfo.isScreenReaderEnabled()) return;
    if (store.get(messageAtom) === message) hideMessage();
  }, VISIBLE_FOR);
}
/** Says why something has failed. */
export const showError = (error: Error, t: AnyT) =>
  showMessage({ text: errorMessage(error, t), isOffline: !(error instanceof ApiError) });
export const hideMessage = () => store.set(messageAtom, null);

export const useMessage = () => useAtomValue(messageAtom, { store });

/** For the layout of all screens. */
export function useMessageLifetime() {
  const pathname = usePathname();
  // Before the new screen is drawn, so that the message does not blink there.
  useLayoutEffect(() => {
    if (store.get(messageAtom)?.path !== pathname) hideMessage();
  }, [pathname]);
}
