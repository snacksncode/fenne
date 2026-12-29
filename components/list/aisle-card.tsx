import { PencilLine, Trash2 } from 'lucide-react-native';
import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { MovingView } from '@/components/native/moving-view';
import type { AisleRows } from '@/components/list/arrange';
import { useRowQuantity } from '@/components/list/quantity';
import { Check } from '@/components/native/check';
import { Strike } from '@/components/native/strike';
import { Text } from '@/components/native/text';
import { AisleGroup } from '@/components/ui/aisle-group';
import { Pill } from '@/components/ui/pill';
import { Swipe, type SwipeAction, swipeActionsOf } from '@/components/ui/swipe';
import { appearAfter, moving, vanish } from '@/constants/motion';
import { type ListItemDTO, useCheck, useIsLastToBuy, useRemoveFromList, useUncheck } from '@/data/list';
import { nameOf } from '@/data/list-rows';
import { useCheckProgress } from '@/hooks/use-check-progress';
import { useLargeText } from '@/hooks/use-large-text';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { openProduct } from '@/lib/opened-product';

const FADED = { name: 0.34, pale: 0.08 };
export const LEAVING = 380;
export const CARD_HEAD = 58;

function useFade(isFaded: boolean) {
  const progress = useCheckProgress(isFaded);
  const fade = useAnimatedStyle(() => ({ opacity: 1 - FADED.name * progress.get() }));
  const fadePale = useAnimatedStyle(() => ({ opacity: 1 - FADED.pale * progress.get() }));
  return { progress, fade, fadePale };
}

type RowProps = { row: ListItemDTO; days: number; hasArrived: boolean; onPlace: (id: string, y: number) => void };

const Row = memo(function Row({ row, days, hasArrived, onPlace }: RowProps) {
  const { t } = useTranslation(['common', 'list']);
  const c = useColors();
  const isLargeText = useLargeText();
  const tick = useCheck();
  const untick = useUncheck();
  const isLast = useIsLastToBuy();
  const remove = useRemoveFromList();
  const name = nameOf(row);
  const amount = useRowQuantity()(row);
  const isBought = !!row.checked_at;
  const later = days > 0 && t('in_days', { count: days });
  const { progress, fade, fadePale } = useFade(isBought);
  const [isPressed, setIsPressed] = useState(false);
  const [isNew] = useState(hasArrived);
  const open = () => openProduct({ from: 'list', rowId: row.id });
  const actions: SwipeAction[] = [{ name: t('list:swipe.remove'), Icon: Trash2, kind: 'remove', isLeaving: true, onPress: () => remove(row.id) }];
  if (!isBought) actions.push({ name: t('list:swipe.change'), Icon: PencilLine, kind: 'other', onPress: open });
  return (
    <MovingView
      entering={isNew ? appearAfter(LEAVING) : undefined}
      exiting={vanish}
      layout={moving}
      onLayout={(event) => onPlace(row.id, event.nativeEvent.layout.y)}
    >
      <Swipe right={actions}>
        <View style={[s.row, isPressed && { backgroundColor: c.pressed }]}>
          <Pressable
            {...swipeActionsOf(actions)}
            accessibilityRole="checkbox"
            accessibilityLabel={[name, amount, later].filter(Boolean).join(', ')}
            accessibilityState={{ checked: isBought }}
            onPressIn={() => setIsPressed(true)}
            onPressOut={() => setIsPressed(false)}
            onPress={() => {
              if (!isBought && isLast(row.id)) haptics.done();
              else haptics.check();
              if (isBought) untick(row.id);
              else tick(row.id);
            }}
            style={s.check}
          >
            <View style={s.circle}><Check isChecked={isBought} /></View>
            <Animated.View style={[s.name, fade]}>
              <Strike progress={progress} numberOfLines={isLargeText ? 4 : 2}>{name}</Strike>
              {later && <Text variant="subheadline" color="onSurfaceMuted">{later}</Text>}
            </Animated.View>
          </Pressable>
          <Animated.View style={[s.amount, fadePale]}>
            <Pill amount={amount} label={t('list:change_named', { name })} onPress={open} style={s.pill} />
          </Animated.View>
        </View>
      </Swipe>
    </MovingView>
  );
});

type Props = {
  group: AisleRows;
  arrived: readonly number[];
  onPlace: (y: number) => void;
  onRowPlace: (id: string, y: number) => void;
};
export function AisleCard({ group: { aisle, items }, arrived, onPlace, onRowPlace }: Props) {
  const { fadePale } = useFade(items.every(({ row }) => row.checked_at));
  return (
    <AisleGroup hasCircles aisle={aisle} headStyle={fadePale} exiting={vanish} layout={moving} onLayout={(event) => onPlace(event.nativeEvent.layout.y)}>
      {items.map(({ row, days }) => (
        <Row key={row.id} row={row} days={days} hasArrived={row.product.id !== null && arrived.includes(row.product.id)} onPlace={onRowPlace} />
      ))}
    </AisleGroup>
  );
}

const s = StyleSheet.create({
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center' },
  check: { flex: 1, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16, paddingVertical: 8 },
  circle: { width: 24, alignItems: 'center' },
  name: { flex: 1 },
  amount: { maxWidth: '50%' },
  pill: { minHeight: 52, justifyContent: 'center', marginLeft: 8, paddingLeft: 4, paddingRight: 16 },
});
