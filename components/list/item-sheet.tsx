import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { mealsAhead } from '@/components/list/arrange';
import { Fact, MealFacts, ProductLink } from '@/components/list/item-facts';
import { fullQuantityText, packOf } from '@/components/list/quantity';
import { useAmounts } from '@/components/products/amounts';
import { Button } from '@/components/ui/button';
import { Chips } from '@/components/ui/chips';
import { Sheet } from '@/components/ui/sheet';
import { Stepper } from '@/components/ui/stepper';
import { Text } from '@/components/ui/text';
import { radius } from '@/constants/layout';
import { useCheck, useList, useRemoveFromList, useRestoreToList, useSetListQuantity, useUncheck, type ListItemDTO, type ListUnit, type Quantity } from '@/data/list';
import { findRow } from '@/data/list-rows';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { showMessage } from '@/lib/message';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** One thing on the list. Its card changes only this shopping; the product itself has its own screen. */
export function ItemSheet({ data }: SheetProps<'list-item'>) {
  const { t } = useTranslation(['common', 'list']);
  const { data: rows = [] } = useList();
  const row = findRow(rows, data.id);
  return (
    <Sheet title={row?.label ?? row?.product.name ?? data.name}>
      {row ? (
        <>
          <ThisTime row={row} />
          <Origin row={row} />
          <ProductLink id={row.product.id} />
        </>
      ) : (
        <Text color="textMuted">{t('list:gone')}</Text>
      )}
    </Sheet>
  );
}

function ThisTime({ row }: { row: ListItemDTO }) {
  const { t } = useTranslation(['common', 'list']);
  const styles = useStyles();
  const { format } = useAmounts();
  const { dismiss } = useSheets();
  const setQuantity = useSetListQuantity();
  const remove = useRemoveFromList();
  const restore = useRestoreToList();

  const removeRow = () => {
    remove(row.id);
    showMessage({ text: t('list:removed', { name: row.label ?? row.product.name }), undo: () => restore(row) });
    void dismiss('list-item', undefined);
  };

  const { less, more } = steps(row);
  const change = (quantity: Quantity | null) => quantity && (() => setQuantity(row.id, quantity));
  return (
    <View style={styles.card}>
      <View style={styles.cardTitle}>
        <Text variant="heading">{t('list:this_time')}</Text>
        <Text variant="detail" color="textMuted">
          {t('list:only_this_shopping')}
        </Text>
      </View>
      <Stepper value={fullQuantityText(row, format)} onLess={change(less) ?? undefined} onMore={change(more) ?? undefined} />
      <Sizes row={row} />
      {!row.checked_at && (
        <>
          <Part row={row} />
          <Button variant="secondary" title={t('list:remove_from_list')} onPress={removeRow} />
        </>
      )}
    </View>
  );
}

/** One pack or piece less and more. Loose grams and millilitres go by full hundreds. */
function steps({ amount, unit, packs }: ListItemDTO): { less: Quantity | null; more: Quantity | null } {
  if (amount === null) {
    const count = packs ?? 1;
    return { less: count > 1 ? { packs: count - 1 } : null, more: { packs: count + 1 } };
  }
  const step = unit === 'szt.' ? 1 : 100;
  const less = (Math.ceil(amount / step) - 1) * step;
  return { less: less > 0 ? { amount: less, unit } : null, more: { amount: (Math.floor(amount / step) + 1) * step, unit } };
}

const SIZES = { g: [250, 500, 1000], ml: [250, 500, 1000], 'szt.': [6, 10] };
const UNITS: Record<ListItemDTO['unit'], ListUnit[]> = {
  g: ['g', 'kg', 'ml', 'l', 'szt.'],
  ml: ['ml', 'l', 'g', 'kg', 'szt.'],
  'szt.': ['szt.', 'g', 'kg', 'ml', 'l'],
};

/** Common amounts, the usual pack among them, and any other one. */
function Sizes({ row }: { row: ListItemDTO }) {
  const { t } = useTranslation(['common', 'list']);
  const { format } = useAmounts();
  const { present } = useSheets();
  const setQuantity = useSetListQuantity();

  const { unit, pack_size: usual } = row.product;
  const pack = packOf(row);
  const current = row.amount !== null ? { size: row.amount, unit: row.unit } : pack;
  const sizes = [...new Set([...SIZES[unit], usual ?? 0, current?.unit === unit ? current.size : 0])].filter(Boolean).sort((a, b) => a - b);

  const take = (amount: number, inUnit: ListUnit) => {
    if (amount === usual && inUnit === unit) setQuantity(row.id, { packs: 1, pack_size: null });
    // Pieces are counted one by one, anything else as a pack of this size, so that there can be two of them.
    else if (inUnit === 'szt.') setQuantity(row.id, { amount, unit: inUnit });
    else setQuantity(row.id, { packs: 1, pack_size: amount, unit: inUnit });
  };
  const askForOther = async () => {
    const other = await present('list-amount', { data: { title: t('list:how_much'), units: UNITS[unit] } });
    if (other) take(other.amount, other.unit);
  };

  return (
    <Chips
      isWrapped
      options={[
        ...sizes.map((size) => ({ value: String(size), label: format(size, unit) })),
        { value: 'other', label: t('list:other_amount') },
      ]}
      value={current?.unit === unit ? String(current.size) : ''}
      onChange={(value) => (value === 'other' ? void askForOther() : take(Number(value), unit))}
    />
  );
}

/** Two of three cans: those are bought and the rest stays on the list. */
function Part({ row }: { row: ListItemDTO }) {
  const { t } = useTranslation(['common', 'list']);
  const styles = useStyles();
  const { dismiss } = useSheets();
  const check = useCheck();
  const uncheck = useUncheck();

  const isInPieces = row.amount !== null && row.unit === 'szt.';
  const whole = isInPieces ? row.amount! : (row.packs ?? 1);
  if (whole <= 1) return null;

  const pack = packOf(row);
  const inOne = row.amount === null && pack?.unit === 'szt.' ? pack.size : 1;
  const take = (count: number) => {
    check(row.id, isInPieces ? { amount: count } : { packs: count });
    showMessage({
      text: t('list:taken', { taken: count * inOne, left: (whole - count) * inOne }),
      undo: () => uncheck(row.id),
    });
    void dismiss('list-item', row.id);
  };
  return (
    <View style={styles.part}>
      <Text variant="strong">{t('list:taken_only')}</Text>
      {Array.from({ length: Math.min(Math.ceil(whole) - 1, 9) }, (_, index) => index + 1).map((count) => (
        <Button key={count} variant="secondary" title={String(count * inOne)} onPress={() => take(count)} style={styles.count} />
      ))}
    </View>
  );
}

/** Why it is on the list: the meals, what they need and who has written it. */
function Origin({ row }: { row: ListItemDTO }) {
  const { t } = useTranslation(['common', 'list']);
  const { describe, formatWhole } = useAmounts();
  const today = useToday();
  const { needed, at_home, product } = row;
  const atHome = at_home === null ? t('list:at_home_some') : at_home > 0 ? describe(at_home, product) : t('list:at_home_none');

  return (
    <>
      <MealFacts productId={product.id} meals={mealsAhead(row, today)} />
      {needed > 0 && <Fact label={t('list:needed_for_meals')}>{formatWhole(needed, product.unit)}</Fact>}
      {needed > 0 && <Fact label={t('list:at_home')}>{atHome}</Fact>}
      {row.from_hand && <Fact label={t('list:from_hand')}>{row.added_by?.name}</Fact>}
    </>
  );
}

const useStyles = createStyles((colors) => ({
  card: { gap: 14, marginBottom: 14, padding: 14, borderRadius: radius.card, borderCurve: 'continuous', backgroundColor: colors.card },
  cardTitle: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 10, paddingHorizontal: 6 },
  part: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingLeft: 6 },
  count: { minWidth: 52, paddingHorizontal: 12 },
}));
