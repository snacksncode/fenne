import { Package, Trash2 } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { inWholePacks, leastOf, mostOf, startOf } from '@/components/products/amount-limits';
import { AmountStepper } from '@/components/products/amount-stepper';
import { useAmounts, useAmountWords } from '@/components/products/amounts';
import { AmountPlace, WriteAmount } from '@/components/products/card-parts';
import { PackForm, type PackSize } from '@/components/products/pack-form';
import { usePatientAmount } from '@/components/products/use-patient-amount';
import { GroupTitle } from '@/components/ui/group-title';
import { type Option, OptionRows } from '@/components/ui/options';
import { MARGIN } from '@/constants/design';
import { useRemoveFromList, useSetListQuantity, type ListItemDTO } from '@/data/list';
import { nameOf } from '@/data/list-rows';
import { type Amount, PACK, tidy, toQuantity } from '@/lib/amount';
import { packOf, packsOfSize, rowAmount, rowWith, shelfAmount } from '@/lib/row-amount';

/** What the dishes need, when one number cannot say it: "240 g, 1 pęczek". */
function useNeeded({ needed_amount, unit, loose }: ListItemDTO) {
  const { t } = useTranslation('products');
  const { format, formatWhole } = useAmounts();
  const inMeasures = Object.entries(loose).map(([measure, count]) => format(count, measure));
  if (inMeasures.length === 0) return;
  return t('card.needed', { amount: [...(needed_amount ? [formatWhole(needed_amount, unit)] : []), ...inMeasures].join(', ') });
}

/** How much of it to buy this time. The product itself stays as it was. */
export function ListCard({ row, onDone, children }: { row: ListItemDTO; /** It is not on the List any more, or not to be changed. */ onDone: () => void; children: ReactNode }) {
  const { t } = useTranslation('products');
  const { write } = useAmountWords();
  const setQuantity = useSetListQuantity();
  const remove = useRemoveFromList();
  const needed = useNeeded(row);
  const [isSizing, setSizing] = useState(false);
  const { id, product } = row;
  const name = nameOf(row);
  const isBought = !!row.checked_at;

  const saved = rowAmount(row);
  const { draft, change, changeNow, settle, cancel } = usePatientAmount(saved, (next) =>
    // Packs of the usual size stay so, also when that size changes later.
    setQuantity(id, next.pack && !row.pack_size ? { packs: next.count } : toQuantity(next))
  );
  const amount = draft ?? saved;
  /** The same as in the row, also when nobody has said it. It is saved only once it is changed. */
  const shown = amount ?? shelfAmount(row);
  const start: Amount =
    product.unit === 'szt.' ? startOf(product) : { count: 1, unit: PACK, pack: product.pack_size ? tidy({ count: product.pack_size, unit: product.unit }) : undefined };
  const label = isBought ? t('card.bought') : t('card.to_buy');

  const setPack = ({ count, unit }: PackSize) => {
    cancel();
    setSizing(false);
    const packs = packsOfSize(rowWith(row, draft), { count, unit });
    if (count === product.pack_size && unit === product.unit) setQuantity(id, { packs, pack_size: null });
    // Pieces are counted one by one, anything else as packs of this size, so that there can be two of them.
    else if (unit === 'szt.') setQuantity(id, { amount: packs * count, unit });
    else setQuantity(id, { packs, pack_size: count, unit });
  };
  const pack = packOf(row);

  if (isSizing) {
    return (
      <View style={{ gap: 4, marginHorizontal: -MARGIN }}>
        <View style={{ paddingHorizontal: MARGIN }}><GroupTitle kind="pack" isOverLines>{t('pack')}</GroupTitle></View>
        <PackForm size={pack ? { count: pack.size, unit: pack.unit } : undefined} unit={product.unit} onSave={setPack} onCancel={() => setSizing(false)} />
      </View>
    );
  }

  const options: Option[] = [{ name: t('pack'), Icon: Package, value: pack ? write(tidy({ count: pack.size, unit: pack.unit })) : t('pack_add'), onPress: () => setSizing(true) }];
  options.push({
    name: t('card.remove'),
    Icon: Trash2,
    isDestructive: true,
    onPress: () => {
      // The amount of a bought thing is also how much of it is at home.
      if (isBought) settle();
      else cancel();
      onDone();
      remove(id);
    },
  });
  return (
    <>
      <AmountPlace>
        <GroupTitle kind="list" isOverLines value={amount ? undefined : needed}>{label}</GroupTitle>
        {shown ? (
          <AmountStepper size="large" label={`${label}, ${name}`} amount={shown} least={leastOf(shown)} most={mostOf(shown)} onChange={(next) => change(inWholePacks(next))} />
        ) : (
          <WriteAmount onPress={() => changeNow(start)} />
        )}
      </AmountPlace>
      {children}
      <OptionRows options={options} />
    </>
  );
}
