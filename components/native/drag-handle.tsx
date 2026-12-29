import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';
import { SystemIcon } from '@/components/native/system-icon';
import { MARGIN } from '@/constants/design';

type Props = {
  label: string;
  value?: string;
  moves: { up: string; down: string };
  onMoveUp?: () => void;
  onMoveDown?: () => void;
};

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

const HANDLE = 17;

const styles = StyleSheet.create({
  place: { position: 'absolute', top: 0, bottom: 0, right: 0, width: HANDLE + 2 * MARGIN },
  handle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
