import type { ComponentProps } from 'react';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { BAR_GAP } from '@/constants/design';

/** Goes up with the keyboard and stops right above it. `bottom` is the free space that its content has under itself without one. */
export const OnKeyboard = ({ bottom, ...props }: ComponentProps<typeof KeyboardStickyView> & { bottom: number }) => (
  <KeyboardStickyView pointerEvents="box-none" offset={{ closed: 0, opened: bottom - BAR_GAP }} {...props} />
);
