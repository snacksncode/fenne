import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { capitalize } from 'remeda';
import { useStockWords } from '@/components/home/use-stock-words';
import { MealSection } from '@/components/list/meal-section';
import { packOf } from '@/components/list/quantity';
import { stepOf } from '@/components/home/amounts';
import { AmountDial } from '@/components/native/amount-dial';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { Pending } from '@/components/native/states';
import { SwitchRow } from '@/components/native/switch-row';
import { useAmounts } from '@/components/products/amounts';
import { asListRow } from '@/components/shopping/as-list-row';
import { useRecipes } from '@/data/recipes';
import { useShopping, useShoppingChanges, type BuyItem, type CheckItem } from '@/data/shopping';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** Something to look at in the kitchen. An amount corrected here counts only in this shopping until it is saved. */
export function CheckSheet({ data: { id, frozen, name } }: SheetProps<'shopping-check'>) {
  const { check, query } = useShopping({ isSheet: true });
  const item = Object.values(check ?? {})
    .flat()
    .find((other) => other.product.id === id && other.frozen === frozen);
  return (
    <Sheet title={name}>
      {!item && <Missing isKnown={!!check} query={query} />}
      {item && <AtHome item={item} />}
      {item && <Facts item={item} />}
    </Sheet>
  );
}

/** The other person has taken care of it while the row was on the screen, or it is still being fetched. */
function Missing({ isKnown, query }: { isKnown: boolean; query: ReturnType<typeof useShopping>['query'] }) {
  const { t } = useTranslation('shopping');
  if (!isKnown) return <Pending query={query} what={t('not_loaded')} />;
  return (
    <Section>
      <Row name={capitalize(t('done'))} isMuted />
    </Section>
  );
}

function AtHome({ item }: { item: CheckItem }) {
  const { t } = useTranslation(['home', 'list']);
  const { answer: give, setAmount } = useShoppingChanges();
  const { product, amount, answer } = item;
  return (
    <AmountDial
      isPatient
      label={t('amount')}
      value={answer?.answer === 'gone' ? 0 : amount}
      unit={product.unit === 'szt.' ? t('list:pieces') : product.unit}
      step={stepOf(product)}
      onChange={(next) => (next > 0 ? setAmount(item, next) : give(item, 'gone'))}
    />
  );
}

/** Something to buy: how much of it, and "Mamy w domu". */
export function BuySheet({ data: { id, name } }: SheetProps<'shopping-buy'>) {
  const { t } = useTranslation(['shopping', 'list']);
  const { describe } = useAmounts();
  const { buy, query } = useShopping({ isSheet: true });
  const item = buy?.find(({ product }) => product.id === id);
  return (
    <Sheet title={name}>
      {(!item || item.isDone) && <Missing isKnown={!!buy} query={query} />}
      {item && !item.isDone && <ToBuy item={item} />}
      {item && (
        <Facts item={item}>
          {!!item.at_home && <Row name={t('list:at_home')} value={describe(item.at_home, item.product)} />}
        </Facts>
      )}
    </Sheet>
  );
}

function ToBuy({ item }: { item: BuyItem }) {
  const { t } = useTranslation(['shopping', 'list']);
  const { format } = useAmounts();
  const { setBuyQuantity, setChosen, setEnough } = useShoppingChanges();
  const {
    product: { id },
    amount,
    packs,
    unit,
    isChosen,
    isEnough,
  } = item;
  const pack = amount === null ? packOf(asListRow(item)) : null;
  const isPieces = amount === null || unit === 'szt.';
  return (
    <>
      <AmountDial
        isPatient
        label={t('list:amount')}
        value={amount ?? packs ?? 1}
        unit={pack ? `× ${format(pack.size, pack.unit)}` : isPieces ? t('list:pieces') : unit}
        step={isPieces ? 1 : 100}
        min={1}
        onChange={(next) => {
          if (!isChosen) setChosen(id, true);
          setBuyQuantity(id, amount === null ? { packs: Math.max(Math.round(next), 1) } : { amount: next });
        }}
      />
      <Section>
        <SwitchRow name={t('have_at_home')} value={isEnough} onChange={(value) => setEnough(id, value)} />
      </Section>
    </>
  );
}

/** Why it is here: the meals with their amounts, and when it was last bought. */
function Facts({ item, children }: { item: BuyItem | CheckItem; children?: ReactNode }) {
  const { t } = useTranslation(['shopping', 'list', 'common']);
  const router = useRouter();
  const { dismissAll } = useSheets();
  const { format } = useAmounts();
  const { relative } = useStockWords();
  const { data: recipes = [] } = useRecipes();
  const { product, meals, last_bought_on, meals_since } = item;

  const amountIn = (recipeId: number) =>
    recipes
      .find(({ id }) => id === recipeId)
      ?.ingredients.filter((ingredient) => ingredient.product.id === product.id)
      .map(({ quantity, unit }) => format(quantity, unit))
      .filter(Boolean)
      .join(' + ');
  const go = async (path: `/recipe/${number}` | `/product/${number}`) => {
    await dismissAll();
    router.push(path);
  };
  return (
    <>
      <MealSection meals={meals} amountIn={amountIn} onOpen={(id) => void go(`/recipe/${id}`)} />
      <Section>
        {children}
        {last_bought_on && <Row name={t('last_bought')} value={relative(last_bought_on)} />}
        {!!meals_since && <Row name={t('meals_since')} value={t('common:meals', { count: meals_since })} />}
        <Row name={t('list:product')} isLink onPress={() => void go(`/product/${product.id}`)} />
      </Section>
    </>
  );
}
