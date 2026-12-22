import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useStockWords } from '@/components/home/use-stock-words';
import { Fact, MealFacts, ProductLink } from '@/components/list/item-facts';
import { fullQuantityText } from '@/components/list/quantity';
import { useAmounts } from '@/components/products/amounts';
import { asListRow } from '@/components/shopping/words';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Stepper } from '@/components/ui/stepper';
import { Text } from '@/components/ui/text';
import { radius } from '@/constants/layout';
import type { ListUnit } from '@/data/list';
import type { BaseUnit } from '@/data/products';
import { useShopping, useShoppingChanges, type BuyItem, type CheckItem } from '@/data/shopping';
import { createStyles } from '@/hooks/use-styles';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** Something to look at in the kitchen. An amount corrected here counts only in this shopping until it is saved. */
export function CheckSheet({ data: { id, frozen, name } }: SheetProps<'shopping-check'>) {
  const { check } = useShopping({ isSheet: true });
  const item = Object.values(check ?? {}).flat().find((other) => other.product.id === id && other.frozen === frozen);
  return (
    <Sheet title={name}>
      {item && <AtHome item={item} />}
      {item && <Facts item={item} />}
      <ProductLink id={id} />
    </Sheet>
  );
}

const UNITS: Record<BaseUnit, ListUnit[]> = { g: ['g', 'kg'], ml: ['ml', 'l'], 'szt.': ['szt.'] };

function AtHome({ item }: { item: CheckItem }) {
  const { t } = useTranslation(['shopping', 'home', 'list']);
  const styles = useStyles();
  const { present } = useSheets();
  const { describe } = useAmounts();
  const { setAmount, clearAnswer } = useShoppingChanges();
  const { product, amount, answer } = item;
  const isGone = answer?.answer === 'gone' || amount === 0;

  const correct = async () => {
    const written = await present('list-amount', { data: { title: t('home:how_much'), units: UNITS[product.unit] } });
    if (written) setAmount(item, written.amount * (written.unit === 'kg' || written.unit === 'l' ? 1000 : 1));
  };
  return (
    <View style={styles.card}>
      <View style={styles.amount}>
        <Text variant="label" color="textMuted">
          {t('list:at_home')}
        </Text>
        <Text variant="section">
          {isGone ? t('list:at_home_none') : amount === null ? t('list:at_home_some') : describe(amount, product)}
        </Text>
      </View>
      <View style={styles.buttons}>
        <Button variant="secondary" title={amount === null ? t('home:enter') : t('home:fix')} onPress={() => void correct()} style={styles.button} />
        {answer?.answer === 'set' && (
          <Button
            variant="secondary"
            title={t('reset')}
            accessibilityLabel={t('reset_amount')}
            onPress={() => clearAnswer(item)}
            style={styles.button}
          />
        )}
      </View>
    </View>
  );
}

/** Something to buy: how much of it, and "Mamy w domu". */
export function BuySheet({ data: { id, name } }: SheetProps<'shopping-buy'>) {
  const { t } = useTranslation(['shopping', 'list']);
  const { describe } = useAmounts();
  const { buy } = useShopping({ isSheet: true });
  const item = buy?.find(({ product }) => product.id === id);
  return (
    <Sheet title={name}>
      {item && <ThisTime item={item} />}
      {item && (
        <Facts item={item}>
          <Fact label={t('list:at_home')}>
            {item.at_home === null
              ? t('list:at_home_some')
              : item.at_home > 0
                ? describe(item.at_home, item.product)
                : t('list:at_home_none')}
          </Fact>
        </Facts>
      )}
      <ProductLink id={id} />
    </Sheet>
  );
}

function ThisTime({ item }: { item: BuyItem }) {
  const { t } = useTranslation(['shopping', 'list']);
  const styles = useStyles();
  const { format } = useAmounts();
  const { setBuyQuantity, setChosen, setEnough } = useShoppingChanges();
  const { product: { id }, amount, packs, isChosen, isEnough, isQuantityChanged } = item;

  const count = amount ?? packs ?? 1;
  const take = (next: number) => setBuyQuantity(id, amount === null ? { packs: next } : { amount: next });
  const less = () => (count > 1 ? take(count - 1) : setChosen(id, false));
  const more = () => (isChosen ? take(count + 1) : setChosen(id, true));
  const words = isEnough ? t('enough_at_home') : isChosen ? fullQuantityText(asListRow(item), format) : t('not_now');
  return (
    <View style={styles.card}>
      <View style={styles.cardTitle}>
        <Text variant="heading">{t('list:this_time')}</Text>
        <Text variant="detail" color="textMuted">
          {t('list:only_this_shopping')}
        </Text>
      </View>
      <Stepper value={words} onLess={isChosen ? less : undefined} onMore={more} />
      <View style={styles.buttons}>
        <Button
          variant="secondary"
          icon={isEnough ? Check : undefined}
          title={t('have_at_home')}
          onPress={() => setEnough(id, !isEnough)}
          style={styles.button}
        />
        {isQuantityChanged && isChosen && (
          <Button
            variant="secondary"
            title={t('reset')}
            accessibilityLabel={t('reset_quantity')}
            onPress={() => setBuyQuantity(id, null)}
            style={styles.button}
          />
        )}
      </View>
    </View>
  );
}

/** Why it is here: the meals with their amounts, and when it was last bought. */
function Facts({ item, children }: { item: BuyItem | CheckItem; children?: ReactNode }) {
  const { t } = useTranslation(['shopping', 'list', 'home']);
  const { formatWhole } = useAmounts();
  const { relative } = useStockWords();
  const { product, meals, needed, last_bought_on, meals_since } = item;
  return (
    <>
      <MealFacts productId={product.id} meals={meals} />
      {needed > 0 && <Fact label={t('list:needed_for_meals')}>{formatWhole(needed, product.unit)}</Fact>}
      {children}
      <Fact label={t('last_bought')} explanation={meals_since ? t('meals_since', { count: meals_since }) : undefined}>
        {last_bought_on ? relative(last_bought_on) : t('home:never_bought')}
      </Fact>
    </>
  );
}

const useStyles = createStyles((colors) => ({
  card: { gap: 14, marginBottom: 14, padding: 14, borderRadius: radius.card, borderCurve: 'continuous', backgroundColor: colors.card },
  cardTitle: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 10, paddingHorizontal: 6 },
  amount: { gap: 2, paddingHorizontal: 6 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: { flexGrow: 1 },
}));
