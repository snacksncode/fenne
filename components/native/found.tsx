import type { ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { BAR_GAP, BAR_HEIGHT } from '@/constants/design';

type Props = {
  /** What covers the top. */
  top?: number;
  /** How far from the bottom of the screen the field stands without the keyboard. */
  below: number;
  children: ReactNode;
};

/** What was found, right above the field that floats over the keyboard. When there is more, it starts at the top. */
export function Found({ top = 0, below, children }: Props) {
  const keyboard = useKeyboardState((state) => (state.isVisible ? state.height : 0));
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'flex-end',
        paddingTop: top,
        paddingBottom: Math.max(keyboard + BAR_GAP, below) + BAR_HEIGHT + SPACE,
      }}
    >
      {children}
    </ScrollView>
  );
}

/** Between the last row and the field. */
const SPACE = 14;
