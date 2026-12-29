import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, CalendarClock, Check, CircleMinus, History, House, type LucideIcon, PencilLine, Refrigerator, ShoppingBasket, Snowflake, Undo2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { capitalize, groupBy } from 'remeda';
import { forEyes } from '@/lib/for-eyes';
import { mealIcons } from '@/components/ui/meal-icons';
import { Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { useAmounts, useAmountWords } from '@/components/products/amounts';
import { AisleIcon } from '@/components/ui/aisle-icon';
import { Empty } from '@/components/ui/empty';
import { type Option, OptionRows } from '@/components/ui/options';
import { OpenArrow } from '@/components/ui/open-arrow';
import { Page } from '@/components/ui/page';
import { GroupTitle } from '@/components/ui/group-title';
import { Card, RowIcon } from '@/components/ui/rows';
import { BottomSheet } from '@/components/ui/sheet';
import { SheetHeader } from '@/components/ui/sheet-title';
import { MARGIN, TITLED_SPACE } from '@/constants/design';
import { useMovements, useUndoMovement, type MovementDTO } from '@/data/home';
import { keys } from '@/data/keys';
import type { BaseUnit, ProductDTO } from '@/data/products';
import { formatRelativeDay, toDay } from '@/date-tools';
import { useAisles } from '@/hooks/use-aisles';
import { useAttempt } from '@/hooks/use-attempt';
import { useLargeText } from '@/hooks/use-large-text';
import { useColors, useMealColors } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { tidy } from '@/lib/amount';
import { go } from '@/lib/navigation';
import { tied } from '@/utils/tied';

/** Every change of the stock, the newest first. Each can be undone. */
export function ProductHistory({ product }: { product: ProductDTO }) {
  const { t } = useTranslation(['home', 'products']);
  const { t: tCommon } = useTranslation();
  const today = useToday();
  const aisles = useAisles();
  const query = useMovements(product.id);
  const attempt = useAttempt();
  const client = useQueryClient();
  const { mutateAsync: undo } = useUndoMovement();
  /** Being sent. Gone from the screen at once, and back when the server refuses. */
  const [undone, setUndone] = useState<number[]>([]);
  const [touched, setTouched] = useState<MovementDTO>();
  const [isOpen, setOpen] = useState(false);
  const close = () => setOpen(false);

  const undoEntry = (id: number) => {
    close();
    setUndone((ids) => [...ids, id]);
    void attempt(
      () =>
        undo({ id, undone: true })
          // Before `undone` lets it go. Somebody can also bring it back, and then it has to be seen again.
          .then(() => client.setQueryData<MovementDTO[]>(keys.movements(product.id), (all) => all?.filter((entry) => entry.id !== id)))
          .finally(() => setUndone((ids) => ids.filter((other) => other !== id))),
      t('products:not_undone')
    );
  };
  const entries = (query.data ?? []).filter(({ id }) => !undone.includes(id));
  const days = Object.entries(groupBy(entries, ({ occurred_at }) => toDay(occurred_at)));

  const recipeId = touched?.meal?.recipe_id;
  const options: Option[] = touched ? [{ name: tCommon('undo'), Icon: Undo2, onPress: () => undoEntry(touched.id) }] : [];
  if (recipeId) {
    options.unshift({
      name: t('products:recipe'),
      Icon: BookOpen,
      onPress: () => {
        close();
        go.recipe(recipeId);
      },
    });
  }
  return (
    <Page
      title={t('history')}
      smallTitle={product.name.trim()}
      contentStyle={s.content}
      floating={
        <BottomSheet isOpen={isOpen} onClose={close} header={touched && <EntryHeader movement={touched} onClose={close} />}>
          <View style={s.sheet}><OptionRows options={options} /></View>
        </BottomSheet>
      }
    >
      <View style={s.product}>
        <AisleIcon isLarge aisle={product.aisle} />
        <View style={[s.fill, { gap: 4 }]}>
          <Text variant="title">{product.name.trim()}</Text>
          <Text variant="subheadline" color="onSurfaceMuted">{aisles.find(({ id }) => id === product.aisle)?.name ?? ' '}</Text>
        </View>
      </View>
      {days.map(([day, movements]) => (
        <View key={day}>
          <GroupTitle kind="day">{capitalize(formatRelativeDay(day, today, tCommon))}</GroupTitle>
          <Card>
            {movements.map((movement) => (
              <Entry
                key={movement.id}
                movement={movement}
                onPress={() => {
                  setTouched(movement);
                  setOpen(true);
                }}
              />
            ))}
          </Card>
        </View>
      ))}
      {!query.data && <Pending query={query} what={t('products:history_not_loaded')} />}
      {query.data && days.length === 0 && <Empty Icon={History} text={t('no_history')} />}
    </Page>
  );
}

const ICONS: Record<MovementDTO['kind'], LucideIcon> = {
  purchase: ShoppingBasket,
  added: House,
  set: PencilLine,
  have: Check,
  move: Snowflake,
  cook: BookOpen,
  expire: CalendarClock,
};

function useEntry({ kind, amount, unit, frozen, label, meal }: MovementDTO) {
  const { t } = useTranslation('home');
  const c = useColors();
  const meals = useMealColors();
  const { format } = useAmounts();
  const { write } = useAmountWords();
  const isGone = kind === 'set' && amount === 0;
  const isGain = kind === 'purchase' || kind === 'added';
  const nameOfKind = () => {
    if (kind === 'move') return t(frozen ? 'kinds.freeze' : 'kinds.unfreeze');
    if (isGone) return t('kinds.gone');
    return kind === 'set' && frozen ? t('kinds.set_frozen') : t(`kinds.${kind}`);
  };
  const name = meal?.name.trim() ?? nameOfKind();

  // A dish with a measure that cannot be converted keeps the recipe's words. The server says them as "0.5 pęczek".
  const [, number, measure = null] = label?.match(/^([\d.]+)(?: (.+))?$/) ?? [];
  const words = number ? format(Number(number), measure) : label;
  const sign = kind === 'cook' ? '−' : isGain ? '+' : '';
  const inBase = unit === 'g' || unit === 'ml' || unit === 'szt.';
  const counted = amount !== null && !isGone && sign + (inBase ? write(tidy({ count: forEyes(amount, unit as BaseUnit), unit })) : format(amount, unit));
  const value = counted || (amount === null && kind === 'cook' && words) || undefined;

  const colorOfKind: Partial<Record<MovementDTO['kind'], string>> = { purchase: c.accentIcon, added: c.goodIcon, have: c.goodIcon, move: c.frozenIcon };
  const color = meal ? meals[meal.category].onTile : colorOfKind[kind];
  const Icon = meal ? mealIcons[meal.category] : isGone ? CircleMinus : kind === 'move' && !frozen ? Refrigerator : ICONS[kind];
  return { name: tied(name), value, isGain, Icon, color };
}

function Entry({ movement, onPress }: { movement: MovementDTO; onPress: () => void }) {
  const c = useColors();
  const isLarge = useLargeText();
  const { name, value, isGain, Icon, color } = useEntry(movement);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityValue={value ? { text: value } : undefined} onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: c.pressed }]}>
      <RowIcon Icon={Icon} color={color} />
      <View style={[s.words, isLarge && s.stacked]}>
        <Text variant="headline" numberOfLines={2} style={!isLarge && s.fill}>{name}</Text>
        {value && <Text variant="subheadline" color={isGain ? 'good' : 'onSurfaceMuted'} numberOfLines={2} style={!isLarge && s.value}>{value}</Text>}
      </View>
      <View style={{ marginHorizontal: -4 }}><OpenArrow /></View>
    </Pressable>
  );
}

function EntryHeader({ movement, onClose }: { movement: MovementDTO; onClose: () => void }) {
  const { name, value, isGain } = useEntry(movement);
  return (
    <SheetHeader title={name} onClose={onClose}>
      {value && <Text variant="subheadline" color={isGain ? 'good' : 'onSurfaceMuted'}>{value}</Text>}
    </SheetHeader>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  content: { gap: TITLED_SPACE },
  product: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sheet: { paddingHorizontal: MARGIN, paddingTop: 16 },
  row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 14, paddingRight: 16, paddingVertical: 8 },
  words: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  stacked: { flexDirection: 'column', alignItems: 'flex-start', gap: 0 },
  value: { maxWidth: '50%', textAlign: 'right' },
});
