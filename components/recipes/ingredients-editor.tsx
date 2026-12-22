import { useCallback, useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useAnimatedRef } from 'react-native-reanimated';
import Sortable, { useCustomHandleContext, useIsInPortalOutlet, useItemContext } from 'react-native-sortables';
import { scheduleOnUI } from 'react-native-worklets';
import { Row } from '@/components/native/row';
import { Placed } from '@/components/native/section';
import { SystemIcon } from '@/components/native/system-icon';
import { useAmounts } from '@/components/products/amounts';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import type { DraftIngredient } from '@/lib/recipe-draft';

export type EditedIngredient = DraftIngredient & { key: string };

type Props = {
  ingredients: EditedIngredient[];
  onEdit: (ingredient: EditedIngredient) => void;
  onRemove: (ingredient: EditedIngredient) => void;
  onReorder: (ingredients: EditedIngredient[]) => void;
};

/** The beginning of a card, like a list being edited in iOS: minus on the left, the handle on the right. */
export function IngredientsEditor({ ingredients, onEdit, onRemove, onReorder }: Props) {
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  const { format } = useAmounts();
  const move = (index: number, by: 1 | -1) => {
    const moved = [...ingredients];
    const [ingredient] = moved.splice(index, 1);
    moved.splice(index + by, 0, ingredient);
    onReorder(moved);
  };
  return (
    <Sortable.Grid
      columns={1}
      data={ingredients}
      keyExtractor={({ key }) => key}
      customHandle
      dragActivationDelay={120}
      overDrag="vertical"
      activeItemScale={1.02}
      onDragStart={haptics.select}
      onDragEnd={({ data }) => onReorder(data)}
      renderItem={({ item, index }) => {
        const name = (item.label ?? item.name).trim();
        return (
          <Placed isFirst={index === 0} isLast={false}>
            <Row
              name={name}
              value={format(item.quantity, item.unit)}
              leading={<SystemIcon of={{ ios: 'minus.circle.fill', android: 'do_not_disturb_on' }} size={22} color="destructiveFill" />}
              trailing={
                <>
                  {item.uncertain && <SystemIcon of={{ ios: 'questionmark.circle.fill', android: 'help' }} size={22} color="primary" />}
                  <View style={styles.handleSpace} />
                </>
              }
              onPress={() => onEdit(item)}
            />
            {item.uncertain && (
              <View accessible accessibilityLabel={t('uncertain', { name })} pointerEvents="none" style={styles.uncertain} />
            )}
            {/* Over the row and not in it, so that a screen reader finds them too. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('remove_named', { name })}
              onPress={() => {
                haptics.tap();
                onRemove(item);
              }}
              style={styles.remove}
            />
            <DragHandle>
              <View
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel={t('reorder', { name })}
                accessibilityActions={[
                  { name: 'increment', label: t('move_down') },
                  { name: 'decrement', label: t('move_up') },
                ]}
                onAccessibilityAction={({ nativeEvent }) => {
                  if (nativeEvent.actionName === 'increment' && index < ingredients.length - 1) move(index, 1);
                  if (nativeEvent.actionName === 'decrement' && index > 0) move(index, -1);
                }}
                style={styles.handle}
              >
                <SystemIcon of={{ ios: 'line.3.horizontal', android: 'drag_handle' }} color="labelFaint" />
              </View>
            </DragHandle>
          </Placed>
        );
      }}
    />
  );
}

/** Like `Sortable.Handle`, which in 1.9 starts a worklet during render and breaks with the React Compiler. */
function DragHandle({ children }: { children: ReactNode }) {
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

  if (isTeleported) return <View style={styles.handlePlace}>{children}</View>;
  return (
    <GestureDetector gesture={gesture.enabled(true)} userSelect="none">
      <View collapsable={false} ref={handle} onLayout={() => scheduleOnUI(measure)} style={styles.handlePlace}>
        {children}
      </View>
    </GestureDetector>
  );
}

// Measured from the edge of the screen, with the margin of the card.
const useStyles = createStyles((colors) => ({
  uncertain: { position: 'absolute', top: 2, bottom: 2, left: 10, right: 10, borderRadius: 12, backgroundColor: colors.uncertain },
  remove: { position: 'absolute', top: 0, bottom: 0, left: 20, width: 58 },
  handleSpace: { width: 24 },
  handlePlace: { position: 'absolute', top: 0, bottom: 0, right: 20, width: 58 },
  handle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
}));
