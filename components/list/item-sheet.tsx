import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';
import { mealsAhead } from '@/components/list/arrange';
import { MealSection } from '@/components/list/meal-section';
import { packOf } from '@/components/list/quantity';
import { useRowActions } from '@/components/list/use-row-actions';
import { AmountDial } from '@/components/native/amount-dial';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { useAmounts } from '@/components/products/amounts';
import { useList, useSetListQuantity, type ListItemDTO, type ListUnit } from '@/data/list';
import { findRow, nameOf } from '@/data/list-rows';
import { useToday } from '@/hooks/use-today';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** One thing on the list: how much of it to buy and what for. The product itself has its own screen. */
export function ItemSheet({ data }: SheetProps<'list-item'>) {
  const { t } = useTranslation('list');
  const { data: rows = [] } = useList();
  const row = findRow(rows, data.id);
  return (
    <Sheet title={row ? nameOf(row) : data.name}>
      {row ? <Details row={row} /> : <Section><Row name={t('gone')} isMuted /></Section>}
    </Sheet>
  );
}

function Details({ row }: { row: ListItemDTO }) {
  const { t } = useTranslation(['common', 'list']);
  const router = useRouter();
  const today = useToday();
  const { present, dismiss, dismissAll } = useSheets();
  const { remove, parts } = useRowActions(row);

  const go = async (path: `/recipe/${number}` | `/product/${number}`) => {
    await dismissAll();
    router.push(path);
  };
  const takePart = async () => {
    const options = parts.map(({ label }) => ({ value: label, label }));
    const chosen = await present('choice', { data: { title: t('list:part'), options } });
    const part = parts.find(({ label }) => label === chosen);
    if (!part) return;
    part.take();
    void dismiss('list-item', row.id);
  };
  const { id } = row.product;
  return (
    <>
      <Amounts row={row}>
        {parts.length > 0 && <Row name={t('list:part')} isLink onPress={() => void takePart()} />}
      </Amounts>
      <MealSection meals={mealsAhead(row, today)} onOpen={(recipeId) => void go(`/recipe/${recipeId}`)} />
      <Section>
        {/* Something new written without a connection becomes a product once the server hears about it. */}
        {id !== null && <Row name={t('list:product')} isLink onPress={() => void go(`/product/${id}`)} />}
      </Section>
      <Section>
        {!row.checked_at && (
          <Row
            name={t('list:remove_from_list')}
            tone="destructive"
            onPress={() => {
              remove();
              void dismiss('list-item', undefined);
            }}
          />
        )}
      </Section>
    </>
  );
}

const SIZES = { g: [250, 500, 1000], ml: [250, 500, 1000], 'szt.': [6, 10] };
const UNITS: Record<ListItemDTO['unit'], ListUnit[]> = {
  g: ['g', 'kg', 'ml', 'l', 'szt.'],
  ml: ['ml', 'l', 'g', 'kg', 'szt.'],
  'szt.': ['szt.', 'g', 'kg', 'ml', 'l'],
};
const OTHER = 'other';

/** How many to take and, for something in packs, of what size. */
function Amounts({ row, children }: { row: ListItemDTO; children: ReactNode }) {
  const { t } = useTranslation(['common', 'list']);
  const { format } = useAmounts();
  const { present } = useSheets();
  const setQuantity = useSetListQuantity();
  const { amount, unit, packs, product } = row;
  const pack = packOf(row);

  const takePacksOf = (size: number, inUnit: ListUnit) => {
    if (size === product.pack_size && inUnit === product.unit) setQuantity(row.id, { packs: packs ?? 1, pack_size: null });
    // Pieces are counted one by one, anything else as packs of this size, so that there can be two of them.
    else if (inUnit === 'szt.') setQuantity(row.id, { amount: size, unit: inUnit });
    else setQuantity(row.id, { packs: packs ?? 1, pack_size: size, unit: inUnit });
  };
  const isInPacks = amount === null;
  const isPieces = isInPacks || unit === 'szt.';
  const hasPack = isInPacks && (!!pack || product.unit !== 'szt.');
  const writeOther = async (title: string) => {
    const other = await present('list-amount', { data: { title, units: UNITS[product.unit] } });
    if (other) takePacksOf(other.amount, other.unit);
  };
  const choosePack = async () => {
    const current = pack?.unit === product.unit ? pack.size : 0;
    const sizes = [...new Set([...SIZES[product.unit], product.pack_size ?? 0, current])].filter(Boolean).sort((a, b) => a - b);
    const chosen = await present('choice', {
      data: {
        title: t('list:pack'),
        value: String(current),
        options: [...sizes.map((size) => ({ value: String(size), label: format(size, product.unit) })), { value: OTHER, label: t('list:other') }],
      },
    });
    if (chosen && chosen !== OTHER) return takePacksOf(Number(chosen), product.unit);
    if (chosen) void writeOther(t('list:pack'));
  };

  return (
    <>
      <AmountDial
        isPatient
        label={t('list:amount')}
        value={isInPacks ? (packs ?? 1) : amount}
        unit={isInPacks && pack ? `× ${format(pack.size, pack.unit)}` : isPieces ? t('list:pieces') : unit}
        step={isPieces ? 1 : 100}
        min={1}
        onChange={(next) => setQuantity(row.id, isInPacks ? { packs: Math.max(Math.round(next), 1) } : { amount: next, unit })}
      />
      <Section>
      {hasPack ? (
        <Row name={t('list:pack')} value={pack ? format(pack.size, pack.unit) : undefined} isLink onPress={() => void choosePack()} />
      ) : (
        <Row name={t('list:unit')} value={isPieces ? t('list:pieces') : unit} isLink onPress={() => void writeOther(t('list:amount'))} />
      )}
      {children}
      </Section>
    </>
  );
}
