import { BookMarked, Check, CircleMinus, Refrigerator, ShoppingBasket, Snowflake } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, View } from 'react-native';
import { pick } from 'remeda';
import { forEyes } from '@/lib/for-eyes';
import { Text } from '@/components/native/text';
import { useAmounts, useAmountWords } from '@/components/products/amounts';
import { AmountPlace, PartAmount, WriteAmount } from '@/components/products/card-parts';
import { leastOf, mostOf, startOf } from '@/components/products/amount-limits';
import { toBuy, useNeedInUnit } from '@/components/products/need';
import { usePatientAmount } from '@/components/products/use-patient-amount';
import { GroupTitle } from '@/components/ui/group-title';
import { type Option, OptionRows } from '@/components/ui/options';
import { AmountStepper } from '@/components/products/amount-stepper';
import { useConfirmStock, useMoveStock, useSetStock, type HomeItemDTO, type Stock } from '@/data/home';
import { useAddToList, useList, useRemoveFromList, useRestoreToList, type ListItemDTO } from '@/data/list';
import { findOpenRow } from '@/data/list-rows';
import type { ProductDTO } from '@/data/products';
import type { IngredientDTO } from '@/data/recipes';
import { useColors } from '@/hooks/use-styles';
import { type Amount, amountOf, inBase, stepped, toQuantity } from '@/lib/amount';
import { haptics } from '@/lib/haptics';

/** What no dish waits for. The fresh one goes to the dishes first, then the frozen one. */
export function freeOf(item: HomeItemDTO | undefined, stock: Stock, isFrozen: boolean) {
  const mine = isFrozen ? stock.frozen : stock.fresh;
  // What cannot be counted together cannot be taken away either.
  if (!item?.needed || !mine || Object.keys(item.loose).length > 0 || (isFrozen && stock.fresh === null)) return undefined;
  const taken = Math.max(0, item.needed - (isFrozen ? stock.fresh! : 0));
  return Math.max(0, mine - taken);
}

type Props = {
  product: ProductDTO;
  /** Missing when there is nothing at home. */
  item: HomeItemDTO | undefined;
  isFrozen: boolean;
  onFrozen: (isFrozen: boolean) => void;
  /** Of the recipe that the card was opened from. */
  ingredient?: Pick<IngredientDTO, 'quantity' | 'unit'>;
  /** The dishes that need it. */
  children?: ReactNode;
};
/** How much of it is at home. Every change is saved at once. */
export function HomeCard({ product, item, isFrozen, onFrozen, ingredient, children }: Props) {
  const { t } = useTranslation('products');
  const c = useColors();
  const { write } = useAmountWords();
  const { format } = useAmounts();
  const setStock = useSetStock();
  const confirm = useConfirmStock();
  const move = useMoveStock();
  const { id, unit } = product;

  const [isFreezingPart, setFreezingPart] = useState(false);
  const stock: Stock = item ?? { fresh: 0, frozen: 0 };
  const place = isFrozen ? 'frozen' : 'fresh';
  const there = stock[place];

  const start = startOf(product);
  const none = { count: 0, unit: product.pack_size ? start.unit : unit };
  const saved = there === 0 ? none : amountOf(there, unit);
  /** The day from which its time counts. A corrected amount does not make it any fresher. */
  const [since] = useState(item && item.fresh !== 0 ? (item.since ?? undefined) : undefined);
  const { draft, change, changeNow, settle, cancel } = usePatientAmount(saved, (next) =>
    setStock(id, { amount: inBase(next).count, unit, ...(isFrozen ? { frozen: true } : { since }) })
  );
  const amount = draft ?? (there ? amountOf(forEyes(there, unit), unit) : saved);
  const isGone = amount?.count === 0;

  /** What there was before "Nie ma", for one more touch. */
  const [before, setBefore] = useState<{ amount?: Amount }>();
  const toggleGone = () => {
    haptics.select();
    // Otherwise the number that is being written would stay over the new amount.
    Keyboard.dismiss();
    if (!isGone) {
      setBefore({ amount });
      return changeNow(none);
    }
    // Only the fresh one can be there without a number, and not next to a frozen one.
    if (before && !before.amount && !isFrozen && stock.frozen === 0) {
      cancel();
      return confirm(id, since);
    }
    changeNow(before?.amount ?? start);
  };

  /** Without a `part` everything goes. */
  const freeze = (part?: number) => {
    haptics.select();
    Keyboard.dismiss();
    setFreezingPart(false);
    // A correction made a moment ago goes first, because the server moves what it knows about.
    settle();
    cancel();
    move(id, { frozen: !isFrozen, amount: part });
    if (part === undefined) onFrozen(!isFrozen);
  };

  const { data: rows = [] } = useList();
  const add = useAddToList();
  const remove = useRemoveFromList();
  const restore = useRestoreToList();
  const listed = findOpenRow(rows, product);
  /** Taken off the List here, for one more touch. */
  const [unlisted, setUnlisted] = useState<ListItemDTO>();
  const isInRecipe = !!ingredient;
  const need = ingredient?.quantity ? { count: ingredient.quantity, unit: ingredient.unit ?? 'szt.' } : undefined;
  const needed = useNeedInUnit(product, need);
  const toggleListed = () => {
    haptics.check();
    if (listed) {
      setUnlisted(listed);
      return remove(listed.id);
    }
    if (unlisted) {
      setUnlisted(undefined);
      return restore(unlisted);
    }
    const missing = needed && toBuy(product, needed, amount ? inBase(amount).count : null);
    add(pick(product, ['id', 'name', 'aisle', 'unit', 'pack_size']), missing ? toQuantity(missing) : undefined);
  };

  const label = isFrozen ? t('card.in_freezer') : t('card.at_home');
  if (isFreezingPart && amount) {
    return (
      <PartAmount
        amount={amount}
        kind="freezer"
        title={t('card.freeze_now')}
        action={t('card.freeze')}
        name={product.name}
        onCancel={() => setFreezingPart(false)}
        onConfirm={(part) => freeze(part.count >= amount.count ? undefined : inBase(part).count)}
      />
    );
  }

  const inWords = need ? write(need) : ingredient && format(null, ingredient.unit);
  const free = isInRecipe ? undefined : freeOf(item, draft ? { ...stock, [place]: inBase(draft).count } : stock, isFrozen);
  const options: Option[] = [{ id: 'list', name: listed ? t('card.on_list') : t('card.to_list'), Icon: listed ? Check : ShoppingBasket, onPress: toggleListed }];
  if (!isInRecipe && !isGone) {
    options.push({ id: 'move', name: isFrozen ? t('card.take_out') : t('card.freeze'), Icon: isFrozen ? Refrigerator : Snowflake, color: c.frozenIcon, onPress: () => freeze() });
    if (!isFrozen && amount && stepped(amount, -1).count >= leastOf(amount)) {
      options.push({ name: t('card.freeze_part'), Icon: Snowflake, color: c.frozenIcon, onPress: () => setFreezingPart(true) });
    }
  }
  return (
    <>
      {!!inWords && (
        <View accessible style={s.need}>
          <BookMarked size={20} color={c.onSurfaceMuted} strokeWidth={2.2} />
          <Text variant="headline" color="onSurfaceMuted" style={s.fill}>{t('card.in_recipe')}</Text>
          <Text variant="headline">{inWords}</Text>
        </View>
      )}
      <AmountPlace>
        <GroupTitle
          isOverLines
          kind={isFrozen ? 'freezer' : 'home'}
          value={!free ? undefined : t('card.free', { amount: write(amountOf(forEyes(free, unit), unit)) })}
        >
          {label}
        </GroupTitle>
        {amount ? (
          <AmountStepper size="large" label={`${label}, ${product.name}`} amount={amount} most={mostOf(amount)} onChange={change} />
        ) : (
          <WriteAmount start={start} onPress={() => changeNow(start)} />
        )}
      </AmountPlace>
      {children}
      <View style={s.options}>
        <OptionRows options={options} />
        {!isInRecipe && <OptionRows options={[{ name: t('card.none'), Icon: CircleMinus, isDestructive: true, isChosen: isGone, onPress: toggleGone }]} />}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  need: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  options: { gap: 16 },
});
