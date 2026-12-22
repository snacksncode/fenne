import { useCallback, useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useAnimatedRef } from 'react-native-reanimated';
import { useCustomHandleContext, useIsInPortalOutlet, useItemContext } from 'react-native-sortables';
import { scheduleOnUI } from 'react-native-worklets';
import { INSET } from '@/components/native/section';
import { SystemIcon } from '@/components/native/system-icon';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  /** For the screen reader, which cannot drag and moves the row by one instead. */
  label: string;
  value?: string;
  moves: { up: string; down: string };
  onMoveUp?: () => void;
  onMoveDown?: () => void;
};

/** What a row is dragged by, at its right end. Goes next to a `Row` whose `trailing` is `handleSpace`, in a `Sortable.Grid` with `customHandle`. */
export function DragHandle({ label, value, moves, onMoveUp, onMoveDown }: Props) {
  const styles = useStyles();
  return (
    <Handle>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={value ? { text: value } : undefined}
        accessibilityActions={[
          { name: 'increment', label: moves.down },
          { name: 'decrement', label: moves.up },
        ]}
        onAccessibilityAction={({ nativeEvent }) => (nativeEvent.actionName === 'increment' ? onMoveDown : onMoveUp)?.()}
        style={styles.handle}
      >
        <SystemIcon of={{ ios: 'line.3.horizontal', android: 'drag_handle' }} color="labelFaint" />
      </View>
    </Handle>
  );
}

export const handleSpace = <View style={{ width: 24 }} />;

/** Like `Sortable.Handle`, which in 1.9 starts a worklet during render and breaks with the React Compiler. */
function Handle({ children }: { children: ReactNode }) {
  const styles = useStyles();
  const isTeleported = useIsInPortalOutlet();
  const { registerHandle, updateActiveHandleMeasurements } = useCustomHandleContext()!;
  const { gesture, isActive, itemKey } = useItemContext();
  const handle = useAnimatedRef<View>();
  useEffect(() => registerHandle(itemKey, handle, false), [handle, itemKey, registerHandle]);
  const measure = useCallback(() => {
    'worklet';
    if (isActive.get()) updateActiveHandleMeasurements(itemKey);
  }, [isActive, itemKey, updateActiveHandleMeasurements]);

  if (isTeleported) return <View style={styles.place}>{children}</View>;
  return (
    <GestureDetector gesture={gesture.enabled(true)} userSelect="none">
      <View collapsable={false} ref={handle} onLayout={() => scheduleOnUI(measure)} style={styles.place}>
        {children}
      </View>
    </GestureDetector>
  );
}

// Measured from the edge of the screen, with the margin of the card.
const useStyles = createStyles(() => ({
  place: { position: 'absolute', top: 0, bottom: 0, right: INSET, width: 58 },
  handle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
}));
