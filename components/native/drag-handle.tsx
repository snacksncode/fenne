import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';
import { SystemIcon } from '@/components/native/system-icon';
import { MARGIN } from '@/constants/design';

type Props = {
  /** For the screen reader, which cannot drag and moves the row by one instead. */
  label: string;
  value?: string;
  moves: { up: string; down: string };
  onMoveUp?: () => void;
  onMoveDown?: () => void;
};

/** What a row is dragged by, at its right end. Goes in a `Sortable.Grid` with `customHandle`. */
export function DragHandle({ label, value, moves, onMoveUp, onMoveDown }: Props) {
  return (
    <Sortable.Handle style={styles.place}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={value ? { text: value } : undefined}
        accessibilityActions={[
          { name: 'increment', label: moves.down },
          { name: 'decrement', label: moves.up },
        ]}
        onAccessibilityAction={({ nativeEvent }) =>
          (nativeEvent.actionName === 'increment' ? onMoveDown : onMoveUp)?.()
        }
        style={styles.handle}
      >
        <SystemIcon of="drag" size={22} color="onSurfaceFaint" />
      </View>
    </Sortable.Handle>
  );
}

/** As wide as its three lines, so that they end where the row does. */
const HANDLE = 17;

const styles = StyleSheet.create({
  place: { position: 'absolute', top: 0, bottom: 0, right: 0, width: HANDLE + 2 * MARGIN },
  handle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
