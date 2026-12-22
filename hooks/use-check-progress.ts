import { useEffect } from 'react';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { check } from '@/constants/motion';

/** One value for the circle and the line through the name. Another touch turns it back from where it is. */
export function useCheckProgress(isChecked: boolean) {
  const progress = useSharedValue(isChecked ? 1 : 0);
  useEffect(() => {
    progress.set(withTiming(isChecked ? 1 : 0, check));
  }, [isChecked, progress]);
  return progress;
}
