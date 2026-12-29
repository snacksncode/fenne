import type { Ref } from 'react';
import type { ScrollView, ScrollViewInstance } from 'react-native';
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewProps } from 'react-native-keyboard-controller';
import type Animated from 'react-native-reanimated';
import type { AnimatedRef } from 'react-native-reanimated';

const ABOVE = 24;

export type ScrollRef = Ref<ScrollView> | Ref<ScrollViewInstance> | Ref<Animated.ScrollView> | AnimatedRef<Animated.ScrollView>;
type Props = Omit<KeyboardAwareScrollViewProps, 'extraKeyboardSpace'> & {
  ref?: ScrollRef;
  covered?: number;
};

export function KeyboardScroll({ ref, covered = 0, ...props }: Props) {
  return (
    <KeyboardAwareScrollView
      ref={ref as Ref<never>}
      bottomOffset={ABOVE}
      extraKeyboardSpace={-covered}
      disableScrollOnKeyboardHide
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      {...props}
    />
  );
}
