import { Check, ChevronDown, ChevronRight, Pencil } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { inWholePacks, leastOf } from '@/components/products/amount-limits';
import { useAmountWords } from '@/components/products/amounts';
import { AmountStepper } from '@/components/products/amount-stepper';
import { type GroupKind, GroupTitle } from '@/components/ui/group-title';
import { LineRow } from '@/components/ui/line-row';
import { mealIcons } from '@/components/ui/meal-icons';
import { BigButton } from '@/components/ui/options';
import type { MealDTO } from '@/data/meals';
import { formatRelativeDay } from '@/date-tools';
import { useBackButton } from '@/hooks/use-back-button';
import { useLargeText } from '@/hooks/use-large-text';
import { BUTTON_GAP } from '@/constants/design';
import { useColors, useMealColors } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { type Amount, stepped } from '@/lib/amount';
import { haptics } from '@/lib/haptics';

export function WriteAmount({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation('products');
  const c = useColors();
  return (
    <GlassTouch accessibilityLabel={t('card.write_amount')} onPress={onPress} containerStyle={s.write} style={s.writePill}>
      <Pencil size={19} color={c.onSurface} strokeWidth={2.2} />
      <Text variant="headline" style={s.shrink}>{t('card.write_amount')}</Text>
    </GlassTouch>
  );
}

type PartProps = {
  amount: Amount;
  startsFull?: boolean;
  kind: GroupKind;
  title: string;
  action: string;
  name: string;
  onCancel: () => void;
  onConfirm: (part: Amount) => void;
};
export function PartAmount({ amount, startsFull, kind, title, action, name, onCancel, onConfirm }: PartProps) {
  const { t } = useTranslation('products');
  const { write } = useAmountWords();
  const isLarge = useLargeText();
  useBackButton(true, onCancel);
  const [part, setPart] = useState(() => (startsFull ? amount : stepped(amount, -1)));
  const rest = { ...amount, count: Math.round((amount.count - part.count) * 100) / 100 };
  return (
    <>
      <View style={s.amount}>
        <GroupTitle kind={kind} value={rest.count > 0 ? t('card.rest', { amount: write(rest) }) : undefined} style={s.close}>{title}</GroupTitle>
        <AmountStepper size="large" label={`${title}, ${name}`} amount={part} least={leastOf(amount)} most={amount.count} onChange={(next) => setPart(inWholePacks(next))} />
      </View>
      <View style={isLarge ? s.column : s.buttons}>
        <BigButton isQuiet text={t('cancel')} onPress={onCancel} style={!isLarge && s.fill} />
        <BigButton
          text={action}
          Icon={Check}
          onPress={() => {
            haptics.check();
            onConfirm(part);
          }}
          style={!isLarge && s.fill}
        />
      </View>
    </>
  );
}

function Dish({ meal: { name, date, category, recipe_id }, isFirst, onPress }: { meal: MealDTO; isFirst: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const c = useColors();
  const { onTile } = useMealColors()[category];
  const Icon = mealIcons[category];
  const day = formatRelativeDay(date, useToday(), t);
  return (
    <LineRow label={`${name.trim()}, ${day}`} isFirst={isFirst} onPress={recipe_id === null ? undefined : onPress}>
      <Icon size={20} color={onTile} strokeWidth={2.2} />
      <Text variant="headline" style={s.fill}>{name.trim()}</Text>
      <Text variant="subheadline" color="onSurfaceMuted">{day}</Text>
      {recipe_id !== null && <ChevronRight size={20} color={c.onSurfaceFaint} strokeWidth={2.5} style={s.arrow} />}
    </LineRow>
  );
}

const FEW = 4;
export function Few<Item>({ title, items, children }: { title: string; items: Item[]; children: (item: Item, isFirst: boolean) => ReactNode }) {
  const { t } = useTranslation('products');
  const c = useColors();
  const [isAll, setAll] = useState(false);
  if (items.length === 0) return null;
  const isShort = !isAll && items.length > FEW;
  return (
    <View>
      <GroupTitle kind="recipes" isOverLines>{title}</GroupTitle>
      {(isShort ? items.slice(0, FEW - 1) : items).map((item, index) => children(item, index === 0))}
      {isShort && (
        <LineRow label={`${t('card.all')}, ${title}`} isFirst={false} onPress={() => setAll(true)}>
          <Text variant="headline" color="onSurfaceMuted" style={s.fill}>{t('card.all')}</Text>
          <ChevronDown size={20} color={c.onSurfaceFaint} strokeWidth={2.5} style={s.down} />
        </LineRow>
      )}
    </View>
  );
}

export function Dishes({ meals, onOpen }: { meals: MealDTO[]; onOpen: (recipeId: number) => void }) {
  const { t } = useTranslation('products');
  return (
    <Few title={t('card.for_meals')} items={meals}>
      {(meal, isFirst) => <Dish key={meal.id} meal={meal} isFirst={isFirst} onPress={() => meal.recipe_id !== null && onOpen(meal.recipe_id)} />}
    </Few>
  );
}

export const AmountPlace = ({ children }: { children: ReactNode }) => <View style={s.amount}>{children}</View>;

const s = StyleSheet.create({
  fill: { flex: 1 },
  shrink: { flexShrink: 1 },
  down: { marginRight: -4 },
  close: { marginBottom: 0 },
  amount: { gap: 4 },
  write: { minHeight: 62, alignSelf: 'flex-start', maxWidth: '100%', justifyContent: 'center' },
  writePill: { minHeight: 52, borderRadius: 26, borderCurve: 'continuous', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 10 },
  column: { gap: 8 },
  buttons: { flexDirection: 'row', gap: BUTTON_GAP },
  arrow: { marginLeft: -6 },
});
