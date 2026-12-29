import { BookMarked, House, type LucideIcon, ShoppingBasket } from 'lucide-react-native';
import { type ComponentRef, memo, type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { isDeepEqual } from 'remeda';
import { useRowQuantity } from '@/components/list/quantity';
import { Check } from '@/components/native/check';
import { MOST, Text } from '@/components/native/text';
import { mostOf } from '@/components/products/amount-limits';
import { AmountStepper } from '@/components/products/amount-stepper';
import { useAmountWords } from '@/components/products/amounts';
import { buyFrom, buyToChange, type Dish, dishesOf, homeAmount, homeFrom, homeToChange, isAsMuch, writeNeeded } from '@/components/shopping/amounts';
import { Pill } from '@/components/ui/pill';
import { CARD_RADIUS } from '@/constants/design';
import { check } from '@/constants/motion';
import type { ShoppingLine } from '@/data/shopping-lines';
import type { BuyQuantity } from '@/data/shopping-math';
import { useLargeText } from '@/hooks/use-large-text';
import { useSize } from '@/hooks/use-size';
import { useCard, useColors } from '@/hooks/use-styles';
import { type Amount, PACK } from '@/lib/amount';

/** As high as what is in it. Another touch turns it back from where it is. */
function Unfolding({ isOpen, children }: { isOpen: boolean; children: ReactNode }) {
  const height = useSharedValue(0);
  const open = useSharedValue(0);
  useEffect(() => open.set(withTiming(Number(isOpen), { ...check, duration: 240 })), [isOpen, open]);
  const frame = useAnimatedStyle(() => ({ height: height.get() * open.get() }));
  return (
    <Animated.View
      pointerEvents={isOpen ? 'auto' : 'none'}
      accessibilityElementsHidden={!isOpen}
      importantForAccessibility={isOpen ? 'auto' : 'no-hide-descendants'}
      style={[{ overflow: 'hidden' }, frame]}
    >
      <View onLayout={(event) => height.set(event.nativeEvent.layout.height)} style={s.unfolded}>{children}</View>
    </Animated.View>
  );
}

/** What there already is, with the sign that it has everywhere. */
const Fact = ({ Icon, color, children }: { Icon: LucideIcon; color: string; children: string }) => (
  <View style={s.fact}>
    <Icon size={15} color={color} strokeWidth={2.4} />
    <Text variant="subheadline" color="onSurfaceMuted">{children}</Text>
  </View>
);

function DishLine({ dish: { name, amount } }: { dish: Dish }) {
  return (
    <View style={s.dish}>
      <Text variant="subheadline" color="onSurfaceMuted" style={s.fill}>{name.trim()}</Text>
      {!!amount && <Text variant="subheadline" color="onSurfaceMuted" style={s.dishAmount}>{amount}</Text>}
    </View>
  );
}

/** To be measured. */
export type RowView = ComponentRef<typeof View>;
type Props = {
  line: ShoppingLine;
  isOpen: boolean;
  onToggle: (line: ShoppingLine) => void;
  /** Without an id it closes. With the row, to see that all of it fits on the screen. */
  onOpen: (id: number | undefined, row: RowView | null) => void;
  /** In the product's unit. Empty is "some". */
  onHome: (line: ShoppingLine, total: number | null) => void;
  onBuy: (line: ShoppingLine, quantity: BuyQuantity) => void;
};

/** The whole row ticks, only the pill opens it. Everything under the name goes the full width, also under the pill. Every decision makes all lines anew, so a row looks at what is in its own. */
export const ShoppingRow = memo(function ShoppingRow({ line, isOpen, onToggle, onOpen, onHome, onBuy }: Props) {
  const { t } = useTranslation('shopping');
  const c = useColors();
  const card = useCard();
  const isLargeText = useLargeText();
  const { fontScale } = useWindowDimensions();
  const firstLine = 22 * Math.min(Math.max(fontScale, 1), MOST.headline);
  const { write } = useAmountWords();
  const quantityOf = useRowQuantity();
  const view = useRef<RowView>(null);
  const { width: pillWidth, place: edit } = useSize();
  /** Its editor is made with the first touch, and stays to fold. */
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen && !wasOpen) setWasOpen(true);

  const { product, meals, row, atHome, isNeeded, isChosen, isChanged } = line;
  const name = product.name.trim();
  const buy = buyToChange(line);
  const home = homeToChange(line);
  const dishes = dishesOf(meals, write);
  const sum = meals.length > 1 && writeNeeded(line, write);
  const bought = isChanged || !line.buy ? write(buy) : quantityOf({ ...line.buy, product });
  const amount = isChosen || isNeeded ? bought : atHome ? write(homeAmount(line)) : undefined;
  const homeFact = isNeeded && !!atHome && t('home_has', { amount: write(homeAmount(line)) });
  const listFact = !!row && t('list_has', { amount: quantityOf(row) }).trim();
  const facts = [sum && t('needed', { amount: sum }), homeFact, listFact];
  return (
    <View ref={view} style={[s.card, card]}>
      <View>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={[name, amount, ...facts, ...dishes.map((dish) => [dish.name, dish.amount].filter(Boolean).join(' '))].filter(Boolean).join(', ')}
          accessibilityState={{ checked: isChosen }}
          onPress={() => onToggle(line)}
          style={({ pressed }) => [s.check, pressed && { backgroundColor: c.pressed }]}
        >
          <View style={[s.head, { paddingRight: pillWidth - 16 }]}>
            <View style={[s.circle, { height: firstLine + 6 }]}><Check isChecked={isChosen} /></View>
            <View style={s.words}>
              <Text variant="headline" numberOfLines={isLargeText ? 4 : 2}>{name}</Text>
            </View>
          </View>
          {facts.some(Boolean) && (
            <View style={s.facts}>
              {!!facts[0] && <Text variant="subheadline">{facts[0]}</Text>}
              {(homeFact || listFact) && (
                <View style={s.have}>
                  {homeFact && <Fact Icon={House} color={c.goodIcon}>{homeFact}</Fact>}
                  {listFact && <Fact Icon={ShoppingBasket} color={c.accentIcon}>{listFact}</Fact>}
                </View>
              )}
            </View>
          )}
          {dishes.length > 0 && (
            <>
              <View style={s.dishesTitle}>
                <BookMarked size={16} color={c.onSurfaceMuted} strokeWidth={2.2} />
                <Text variant="section" color="onSurfaceMuted">{t('meals')}</Text>
              </View>
              <View style={s.dishes}>{dishes.map((dish) => <DishLine key={dish.name} dish={dish} />)}</View>
            </>
          )}
        </Pressable>
        <View {...edit} style={s.edit}>
          <Pill amount={amount} isOpen={isOpen} label={t('change_named', { name })} onPress={() => onOpen(isOpen ? undefined : product.id, view.current)} style={s.pill} />
        </View>
      </View>
      {wasOpen && (
        <Unfolding isOpen={isOpen}>
          {/* Nobody counts packages of an unknown size at home: there is some of it or nothing. */}
          <Stepper name={t('home')} of={name} amount={home} most={home.unit === PACK ? 1 : mostOf(home)} onChange={(next) => onHome(line, homeFrom(next))} />
          <Stepper name={t('buying')} of={name} amount={buy} most={mostOf(buy)} isBuying={isChosen} onChange={(next, by) => onBuy(line, buyFrom(line, next, by))} />
        </Unfolding>
      )}
    </View>
  );
}, isDeepEqual);

type StepperProps = { name: string; of: string; amount: Amount; most: number; isBuying?: boolean; onChange: (amount: Amount, by?: 1 | -1) => void };
function Stepper({ name, of, amount, onChange, ...props }: StepperProps) {
  const isLargeText = useLargeText();
  // Half a kilogram is counted as 500 g, but the unit must not change under a number that is still being written.
  const [last, setLast] = useState<Amount>();
  const change = (next: Amount, by?: 1 | -1) => {
    setLast(next);
    onChange(next, by);
  };
  return (
    <View style={[s.stepper, isLargeText && s.under]}>
      <Text variant="headline" accessibilityElementsHidden importantForAccessibility="no" style={{ flexGrow: 1 }}>{name}</Text>
      <View style={s.buttons}><AmountStepper label={`${of}, ${name}`} amount={last && isAsMuch(last, amount) ? last : amount} onChange={change} {...props} /></View>
    </View>
  );
}

/** Rows that are still being counted. */
export function ShoppingSkeleton() {
  const { t } = useTranslation('common');
  const c = useColors();
  const card = useCard();
  const ink = { backgroundColor: c.control };
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t('loading')} style={{ gap: 12 }}>
      {/* The heading of a group. */}
      <View style={[s.bar, ink, { width: 120, marginVertical: 4 }]} />
      {[128, 96, 150, 110].map((width) => (
        <View key={width} style={[s.card, s.check, card]}>
          <View style={[s.head, { alignItems: 'center' }]}>
            <View style={[s.mark, ink]} />
            <View style={s.fill}><View style={[s.bar, ink, { width }]} /></View>
            <View style={[s.amount, ink]} />
          </View>
          <View style={[s.bar, s.small, ink, { width: 52 }]} />
          <View style={[s.bar, s.small, ink, { width: width + 40 }]} />
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  card: { borderWidth: 1, borderRadius: CARD_RADIUS, borderCurve: 'continuous', overflow: 'hidden' },
  check: { paddingVertical: 16, paddingHorizontal: 16 },
  // The circle, the first line of the name and the pill have one middle.
  head: { minHeight: 28, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  words: { flex: 1, paddingTop: 3 },
  facts: { gap: 4, marginTop: 4, marginLeft: 36 },
  have: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dishesTitle: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, marginLeft: 36, marginBottom: 4 },
  dishes: { gap: 6, marginLeft: 36 },
  dish: { flexDirection: 'row', gap: 12 },
  dishAmount: { flexShrink: 0, maxWidth: '50%', textAlign: 'right' },
  circle: { width: 24, alignItems: 'center', justifyContent: 'center' },
  edit: { position: 'absolute', top: 0, right: 0, maxWidth: '50%' },
  // Not higher, or it would take the touches of what stands under the name.
  pill: { minHeight: 48, paddingTop: 16, justifyContent: 'flex-start', paddingLeft: 14, paddingRight: 16 },
  unfolded: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 2, paddingBottom: 16, paddingHorizontal: 16, gap: 8 },
  stepper: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 6 },
  under: { flexDirection: 'column', alignItems: 'flex-start' },
  buttons: { minWidth: 172 },
  mark: { width: 24, height: 24, borderRadius: 12 },
  bar: { height: 14, borderRadius: 7 },
  amount: { width: 72, height: 28, borderRadius: 14 },
  small: { height: 11, marginLeft: 36, marginTop: 12 },
});
