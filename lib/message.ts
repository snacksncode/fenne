import { usePathname } from 'expo-router';
import { atom, getDefaultStore, useAtomValue } from 'jotai';
import { useLayoutEffect } from 'react';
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
};

const messageAtom = atom<Message | null>(null);
const store = getDefaultStore();

/** Says what has just happened, in the bar at the bottom. It stays until the next message or until the screen is left. */
export const showMessage = (message: Message) => store.set(messageAtom, message);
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
