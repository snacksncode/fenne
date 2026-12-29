import { receiveShared } from '@/lib/shared';

export const redirectSystemPath = ({ path, initial }: { path: string; initial: boolean }) => {
  if (!path.includes('://expo-sharing')) return path;
  receiveShared();
  return initial ? '/' : '';
};
