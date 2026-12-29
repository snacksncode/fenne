import { usePathname } from 'expo-router';
import { atom, getDefaultStore, useAtomValue } from 'jotai';
import { useLayoutEffect } from 'react';
import { AccessibilityInfo } from 'react-native';
import { errorMessage, type AnyT } from '@/i18n/error-messages';
import { ApiError } from '@/lib/errors';

type Message = {
  text: string;
  undo?: () => unknown;
  action?: { label: string; onPress: () => void };
  path?: string;
  isOffline?: boolean;
  stays?: boolean;
};

const VISIBLE_FOR = 5000;

const messageAtom = atom<Message | null>(null);
const store = getDefaultStore();

export function showMessage(message: Message) {
  store.set(messageAtom, message);
  if (message.stays) return;
  setTimeout(async () => {
    if (await AccessibilityInfo.isScreenReaderEnabled()) return;
    if (store.get(messageAtom) === message) hideMessage();
  }, VISIBLE_FOR);
}
export const showError = (error: unknown, t: AnyT, { what, ...more }: { what?: string } & Pick<Message, 'stays' | 'path'> = {}) =>
  showMessage({ ...more, text: [what, errorMessage(error, t)].filter(Boolean).join(' '), isOffline: !(error instanceof ApiError) });
export const hideMessage = () => store.set(messageAtom, null);

export const useMessage = () => useAtomValue(messageAtom, { store });

export function useMessageLifetime() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    if (store.get(messageAtom)?.path !== pathname) hideMessage();
  }, [pathname]);
}
