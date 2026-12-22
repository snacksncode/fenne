import { GripVertical, Trash2 } from 'lucide-react-native';
import { useCallback, useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useAnimatedRef } from 'react-native-reanimated';
import Sortable, { useCustomHandleContext, useIsInPortalOutlet, useItemContext } from 'react-native-sortables';
import { scheduleOnUI } from 'react-native-worklets';
import { useAmounts } from '@/components/products/amounts';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Touchable } from '@/components/ui/touchable';
import { GUTTER, radius } from '@/constants/layout';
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

/** Touch to change, swipe to remove and drag by the handle to move. */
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
        const name = item.label ?? item.name;
        return (
          <ReanimatedSwipeable
            friction={1.5}
            rightThreshold={35}
            overshootFriction={8}
            renderRightActions={() => (
              // The sheet has the same.
              <View style={styles.actions} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <Touchable accessibilityLabel={t('remove')} onPress={() => onRemove(item)} style={styles.remove}>
                  <Icon of={Trash2} size={22} color="onText" />
                </Touchable>
              </View>
            )}
            childrenContainerStyle={styles.row}
          >
            <View style={styles.main}>
              <ListRow name={name} amount={format(item.quantity, item.unit)} onPress={() => onEdit(item)} />
            </View>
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
                <Icon of={GripVertical} size={22} color="outline" />
              </View>
            </DragHandle>
          </ReanimatedSwipeable>
        );
      }}
    />
  );
}

/** Like `Sortable.Handle`, which in 1.9 starts a worklet during render and breaks with the React Compiler. */
function DragHandle({ children }: { children: ReactNode }) {
  const isTeleported = useIsInPortalOutlet();
  const { registerHandle, updateActiveHandleMeasurements } = useCustomHandleContext()!;
  const { gesture, isActive, itemKey } = useItemContext();
  const handle = useAnimatedRef<View>();
  useEffect(() => registerHandle(itemKey, handle, false), [handle, itemKey, registerHandle]);
  const measure = useCallback(() => {
    'worklet';
    if (isActive.get()) updateActiveHandleMeasurements(itemKey);
  }, [isActive, itemKey, updateActiveHandleMeasurements]);

  if (isTeleported) return <View>{children}</View>;
  return (
    <GestureDetector gesture={gesture.enabled(true)} userSelect="none">
      <View collapsable={false} ref={handle} onLayout={() => scheduleOnUI(measure)}>
        {children}
      </View>
    </GestureDetector>
  );
}

const useStyles = createStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background },
  main: { flex: 1 },
  handle: { width: 48, height: 48, marginRight: GUTTER - 13, alignItems: 'center', justifyContent: 'center' },
  actions: { paddingVertical: 4, paddingHorizontal: 8 },
  remove: {
    flex: 1,
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.row,
    backgroundColor: colors.danger,
  },
}));
