import { useEffect } from 'react';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { check } from '@/constants/motion';

export function useCheckProgress(isChecked: boolean) {
  const progress = useSharedValue(isChecked ? 1 : 0);
  useEffect(() => {
    progress.set(withTiming(isChecked ? 1 : 0, check));
  }, [isChecked, progress]);
  return progress;
}
