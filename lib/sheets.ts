import { TrueSheet } from '@lodev09/react-native-true-sheet';

/** What is in them is in `components/account/sheets.tsx`. */
export type AccountSheet = 'log-in' | 'start-with-code' | 'name' | 'name-to-invite' | 'email' | 'password' | 'join-household';

const closing = new Map<AccountSheet, () => void>();

/** Opens a sheet from anywhere. Done when it is closed again. */
export const openSheet = (name: AccountSheet) =>
  new Promise<void>((resolve, reject) => {
    closing.set(name, resolve);
    TrueSheet.present(name).catch(reject);
  });

/** For `onDidDismiss`. */
export const sheetClosed = (name: AccountSheet) => {
  closing.get(name)?.();
  closing.delete(name);
};

/** Every open one, also a `BottomSheet`. Done when they are gone. */
export const closeSheets = () => TrueSheet.dismissAll();
