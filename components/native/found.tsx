import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ScrollView, type ScrollViewInstance } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { LinesContext, useLonelyLines } from '@/components/native/lines';
import { UpwardContext } from '@/components/native/section';
import { BAR_GAP, BAR_HEIGHT } from '@/constants/design';
import { useScreenReader } from '@/hooks/use-screen-reader';

type Props = {
  /** Another one goes back to the best. */
  query: string;
  /** What covers the top. */
  top?: number;
  /** How far from the bottom of the screen the field stands without the keyboard. */
  below: number;
  /** How high the field is, with a message above it. */
  height?: number;
  /** Sections with rows, from the best. */
  children: ReactNode;
};

/**
 * What was found, above the field that floats over the keyboard: the best right above it, under the thumb, and the next
 * ones upwards. A screen reader goes from the top, so for it the best is there.
 */
export function Found({ query, top = 0, below, height = BAR_HEIGHT, children }: Props) {
  const keyboard = useKeyboardState((state) => (state.isVisible ? state.height : 0));
  const isUpward = !useScreenReader();
  const list = useRef<ScrollViewInstance>(null);
  /** By a finger. */
  const isMoved = useRef(false);
  const showBest = () => {
    if (isMoved.current) return;
    if (isUpward) list.current?.scrollToEnd({ animated: false });
    else list.current?.scrollTo({ y: 0, animated: false });
  };
  // Before anything is drawn, so that the rows do not jump with every letter.
  useLayoutEffect(() => {
    isMoved.current = false;
    if (isUpward) list.current?.scrollToEnd({ animated: false });
    else list.current?.scrollTo({ y: 0, animated: false });
  }, [query, keyboard, isUpward]);
  const { lines, check } = useLonelyLines();
  const checkLines = () => check(() => (list.current?.getBoundingClientRect().top ?? 0) + top);
  return (
    <LinesContext value={lines}>
      <UpwardContext value={isUpward}>
        <ScrollView
          ref={list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentInsetAdjustmentBehavior="never"
          onScrollBeginDrag={() => {
            isMoved.current = true;
          }}
          onScroll={checkLines}
          scrollEventThrottle={16}
          onContentSizeChange={() => {
            showBest();
            checkLines();
          }}
          contentContainerStyle={{
            flexGrow: 1,
            flexDirection: isUpward ? 'column-reverse' : 'column',
            justifyContent: isUpward ? 'flex-start' : 'flex-end',
            paddingTop: top,
            paddingBottom: Math.max(keyboard + BAR_GAP, below) + height + SPACE,
          }}
        >
          {children}
        </ScrollView>
      </UpwardContext>
    </LinesContext>
  );
}

/** Between the last row and the field. */
const SPACE = 14;
