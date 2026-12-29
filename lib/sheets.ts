import { TrueSheet } from '@lodev09/react-native-true-sheet';

export type AccountSheet = 'log-in' | 'start-with-code' | 'name' | 'name-to-invite' | 'email' | 'password' | 'join-household';

const closing = new Map<AccountSheet, () => void>();

export const openSheet = (name: AccountSheet) =>
  new Promise<void>((resolve, reject) => {
    closing.set(name, resolve);
    TrueSheet.present(name).catch(reject);
  });

export const sheetClosed = (name: AccountSheet) => {
  closing.get(name)?.();
  closing.delete(name);
};

export const closeSheets = () => TrueSheet.dismissAll();
