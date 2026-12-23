import { receiveShared } from '@/lib/shared';

/**
 * Something shared with Fenne opens the app at a link that has no screen. The app starts as usual or stays where it is,
 * and `useShared` opens the import once somebody is signed in.
 */
export const redirectSystemPath = ({ path, initial }: { path: string; initial: boolean }) => {
  if (!path.includes('://expo-sharing')) return path;
  receiveShared();
  return initial ? '/' : '';
};
