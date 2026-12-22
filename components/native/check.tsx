import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SystemIcon } from '@/components/native/system-icon';
import { spring } from '@/constants/motion';

/** Only a picture, as in Reminders. The row with `isChecked` is the checkbox. */
export function Check({ isChecked }: { isChecked: boolean }) {
  const filled = useSharedValue(isChecked ? 1 : 0);
  useEffect(() => {
    filled.set(withSpring(isChecked ? 1 : 0, spring));
  }, [isChecked, filled]);
  const style = useAnimatedStyle(() => ({
    position: 'absolute',
    opacity: Math.min(filled.get() * 2, 1),
    transform: [{ scale: 0.6 + 0.4 * filled.get() }],
  }));
  return (
    <>
      <SystemIcon of="unchecked" size={25} color="labelFaint" />
      <Animated.View style={style}>
        <SystemIcon of="checked" size={25} color="primary" />
      </Animated.View>
    </>
  );
}
