import { Package, ShoppingBasket, Trash2 } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { inWholePacks, leastOf, mostOf, startOf } from '@/components/products/amount-limits';
import { AmountStepper } from '@/components/products/amount-stepper';
import { useAmounts, useAmountWords } from '@/components/products/amounts';
import { AmountPlace, PartAmount, WriteAmount } from '@/components/products/card-parts';
import { PackForm, type PackSize } from '@/components/products/pack-form';
import { usePatientAmount } from '@/components/products/use-patient-amount';
import { GroupTitle } from '@/components/ui/group-title';
import { type Option, OptionRows } from '@/components/ui/options';
import { MARGIN } from '@/constants/design';
import { useCheck, useRemoveFromList, useSetListQuantity, type ListItemDTO } from '@/data/list';
import { nameOf } from '@/data/list-rows';
import { type Amount, inBase, PACK, stepped, tidy, toQuantity } from '@/lib/amount';
import { packsOfSize, rowAmount, rowWith } from '@/lib/row-amount';

/** What the dishes need, for a name alone: "240 g, 1 pęczek". */
function useNeeded({ needed_amount, unit, loose }: ListItemDTO) {
  const { t } = useTranslation('products');
  const { format, formatWhole } = useAmounts();
  const all = [needed_amount ? formatWhole(needed_amount, unit) : '', ...Object.entries(loose).map(([measure, count]) => format(count, measure))].filter(Boolean);
  return all.length > 0 ? t('card.needed', { amount: all.join(', ') }) : undefined;
}

/** How much of it to buy this time. The product itself stays as it was. */
export function ListCard({ row, onDone, children }: { row: ListItemDTO; /** It is not on the List any more, or not to be changed. */ onDone: () => void; children: ReactNode }) {
  const { t } = useTranslation('products');
  const { write } = useAmountWords();
  const setQuantity = useSetListQuantity();
  const check = useCheck();
  const remove = useRemoveFromList();
  const needed = useNeeded(row);
  const [mode, setMode] = useState<'part' | 'pack'>();
  const { id, product } = row;
  const name = nameOf(row);
  const isBought = !!row.checked_at;

  const saved = rowAmount(row);
  const { draft, change, changeNow, settle, cancel } = usePatientAmount(saved, (next) =>
    // Packs of the usual size stay so, also when that size changes later.
    setQuantity(id, next.pack && !row.pack_size ? { packs: next.count } : toQuantity(next))
  );
  const amount = draft ?? saved;
  const start: Amount =
    product.unit === 'szt.' ? startOf(product) : { count: 1, unit: PACK, pack: product.pack_size ? tidy({ count: product.pack_size, unit: product.unit }) : undefined };
  const label = isBought ? t('card.bought') : t('card.to_buy');

  const buyPart = (part: Amount) => {
    onDone();
    if (!amount || part.count >= amount.count) return check(id);
    check(id, part.pack || part.unit === PACK ? { packs: part.count } : { amount: inBase(part).count });
  };
  const setPack = ({ count, unit }: PackSize) => {
    cancel();
    setMode(undefined);
    const packs = packsOfSize(rowWith(row, draft), { count, unit });
    if (count === product.pack_size && unit === product.unit) setQuantity(id, { packs, pack_size: null });
    // Pieces are counted one by one, anything else as packs of this size, so that there can be two of them.
    else if (unit === 'szt.') setQuantity(id, { amount: packs * count, unit });
    else setQuantity(id, { packs, pack_size: count, unit });
  };
  const pack = amount?.pack && inBase(amount.pack);

  if (mode === 'part' && amount) {
    return (
      <PartAmount
        amount={amount}
        kind="list"
        title={t('card.buy_now')}
        action={t('card.bought')}
        name={name}
        onCancel={() => setMode(undefined)}
        onConfirm={buyPart}
      />
    );
  }
  if (mode === 'pack') {
    return (
      <View style={{ gap: 4, marginHorizontal: -MARGIN }}>
        <View style={{ paddingHorizontal: MARGIN }}><GroupTitle kind="pack" isOverLines>{t('pack')}</GroupTitle></View>
        <PackForm size={pack as PackSize | undefined} unit={product.unit} onSave={setPack} onCancel={() => setMode(undefined)} />
      </View>
    );
  }

  const options: Option[] = [{ name: t('pack'), Icon: Package, value: write(amount?.pack), onPress: () => setMode('pack') }];
  if (!isBought) {
    if (amount && stepped(amount, -1).count >= leastOf(amount)) {
      options.unshift({
        name: t('card.part'),
        Icon: ShoppingBasket,
        onPress: () => {
          settle();
          setMode('part');
        },
      });
    }
    options.push({
      name: t('card.remove'),
      Icon: Trash2,
      isDestructive: true,
      onPress: () => {
        cancel();
        onDone();
        remove(id);
      },
    });
  }
  return (
    <>
      <AmountPlace>
        <GroupTitle kind="list" isOverLines value={amount ? undefined : needed}>{label}</GroupTitle>
        {amount ? (
          <AmountStepper size="large" label={`${label}, ${name}`} amount={amount} least={leastOf(amount)} most={mostOf(amount)} onChange={(next) => change(inWholePacks(next))} />
        ) : (
          <WriteAmount start={start} onPress={() => changeNow(start)} />
        )}
      </AmountPlace>
      {children}
      <OptionRows options={options} />
    </>
  );
}
