import type { Ref } from 'react';
import type { ScrollView, ScrollViewInstance } from 'react-native';
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewProps } from 'react-native-keyboard-controller';
import type Animated from 'react-native-reanimated';
import type { AnimatedRef } from 'react-native-reanimated';

/** Between what is being written and the keyboard. */
const ABOVE = 24;

export type ScrollRef = Ref<ScrollView> | Ref<ScrollViewInstance> | Ref<Animated.ScrollView> | AnimatedRef<Animated.ScrollView>;
type Props = Omit<KeyboardAwareScrollViewProps, 'extraKeyboardSpace'> & {
  ref?: ScrollRef;
  /** The part of the free space at the bottom that is only for what the keyboard covers or moves up, e.g. for the tabs. Without it the space would be there twice. */
  covered?: number;
};

/** Every page that can have the keyboard over it. The room for the keyboard comes and goes together with it, never before. */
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
