import { PencilLine, Trash2 } from 'lucide-react-native';
import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle } from 'react-native-reanimated';
import { MovingView } from '@/components/native/moving-view';
import type { AisleRows } from '@/components/list/arrange';
import { useRowQuantity } from '@/components/list/quantity';
import { Check } from '@/components/native/check';
import { Strike } from '@/components/native/strike';
import { Text } from '@/components/native/text';
import { AisleIcon } from '@/components/ui/aisle-icon';
import { Pill } from '@/components/ui/pill';
import { Swipe, type SwipeAction, swipeActionsOf } from '@/components/ui/swipe';
import { moving, out, vanish } from '@/constants/motion';
import { type ListItemDTO, useCheck, useIsLastToBuy, useRemoveFromList, useUncheck } from '@/data/list';
import { nameOf } from '@/data/list-rows';
import { useCheckProgress } from '@/hooks/use-check-progress';
import { useLargeText } from '@/hooks/use-large-text';
import { useCard, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { openProduct } from '@/lib/opened-product';

/** How much a bought thing fades: somebody still reads what the other person has bought. Its circle stays as it is. The amount and the name of the aisle are already paler than a name, so they fade less. */
const FADED = { name: 0.34, pale: 0.08 };
/** How long the screen above takes to go away. */
export const LEAVING = 380;
/** From the top of a card to its first row. */
export const CARD_HEAD = 58;

function useFade(isFaded: boolean) {
  const progress = useCheckProgress(isFaded);
  const fade = useAnimatedStyle(() => ({ opacity: 1 - FADED.name * progress.get() }));
  const fadePale = useAnimatedStyle(() => ({ opacity: 1 - FADED.pale * progress.get() }));
  return { progress, fade, fadePale };
}

type RowProps = { row: ListItemDTO; days: number; /** The shopping has just brought it. */ hasArrived: boolean; onPlace: (id: string, y: number) => void };

/** One thing to buy. Touching it anywhere but its amount ticks it. A tick makes new aisles, but the other rows stay the same. */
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
  const actions: SwipeAction[] = [{ name: t('list:swipe.change'), Icon: PencilLine, kind: 'other', onPress: open }];
  // What is bought is at home already, so there is nothing to take off the List.
  if (!isBought) {
    actions.unshift({
      name: t('list:swipe.remove'),
      Icon: Trash2,
      kind: 'remove',
      isLeaving: true,
      onPress: () => remove(row.id),
    });
  }
  return (
    <MovingView
      entering={isNew ? FadeIn.delay(LEAVING).duration(180).easing(out) : undefined}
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
  /** Ids of products. */
  arrived: readonly number[];
  onPlace: (y: number) => void;
  /** The same one every time, or all rows are drawn again. */
  onRowPlace: (id: string, y: number) => void;
};
/** One aisle of the shop with its things. Without a name when the names could not be fetched. */
export function AisleCard({ group: { aisle, items }, arrived, onPlace, onRowPlace }: Props) {
  const card = useCard();
  const { fadePale } = useFade(items.every(({ row }) => row.checked_at));
  return (
    <MovingView exiting={vanish} layout={moving} onLayout={(event) => onPlace(event.nativeEvent.layout.y)} style={[s.card, card, !aisle && s.nameless]}>
      {aisle && (
        <Animated.View style={[s.head, fadePale]}>
          <AisleIcon aisle={aisle.id} />
          <Text accessibilityRole="header" variant="headline" color="onSurfaceMuted" numberOfLines={2} style={s.name}>{aisle.name}</Text>
        </Animated.View>
      )}
      {items.map(({ row, days }) => (
        <Row key={row.id} row={row} days={days} hasArrived={row.product.id !== null && arrived.includes(row.product.id)} onPlace={onRowPlace} />
      ))}
    </MovingView>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 24, borderCurve: 'continuous', overflow: 'hidden', paddingTop: 14, paddingBottom: 8 },
  nameless: { paddingTop: 8 },
  // The tile is above the middle of the circles, and the name above the names.
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 16, marginBottom: 4 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center' },
  check: { flex: 1, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16, paddingVertical: 8 },
  circle: { width: 24, alignItems: 'center' },
  name: { flex: 1 },
  // A long amount in large letters leaves more than half for the name.
  amount: { maxWidth: '50%' },
  // Between what ticks and what opens there is a bit that does nothing, for a finger that slips.
  pill: { minHeight: 52, justifyContent: 'center', marginLeft: 8, paddingLeft: 4, paddingRight: 16 },
});
