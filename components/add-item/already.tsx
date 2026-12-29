import { House, type LucideIcon, ShoppingBasket, Snowflake } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import type { Added } from '@/components/add-item/adding';
import type { Where } from '@/components/add-item/amounts';
import { forEyes } from '@/lib/for-eyes';
import { useRowQuantity } from '@/components/list/quantity';
import { Text } from '@/components/native/text';
import { useAmountWords } from '@/components/products/amounts';
import { isOnlyFrozen, useShownHome } from '@/data/home';
import { useList } from '@/data/list';
import { findOpenRow } from '@/data/list-rows';
import type { ProductOption } from '@/data/products';
import { useColors } from '@/hooks/use-styles';
import { amountOf } from '@/lib/amount';

export type Fact = { Icon: LucideIcon; color: string; amount: string; spoken: string };

/** Where each thing already is, without what was added on this screen. Asked once for all the rows, so that not every one of them follows the List and the home. */
export function useAlready(where: Where) {
  const { t } = useTranslation('shopping');
  const { write } = useAmountWords();
  const c = useColors();
  const quantityOf = useRowQuantity();
  const { data: rows = [] } = useList();
  const { data: home = [] } = useShownHome();
  return (option: ProductOption, added?: Added): Fact[] => {
    const isOnlyFromHere = (place: Where) => place === where && !!added && !added.wasThere;
    const row = findOpenRow(rows, option);
    const item = home.find(({ product }) => product.id === option.id);
    const facts: Fact[] = [];
    if (row && !isOnlyFromHere('list')) {
      const amount = quantityOf(row);
      facts.push({ Icon: ShoppingBasket, color: c.accentIcon, amount, spoken: t('list_has', { amount }).trim() });
    }
    if (item && (item.fresh !== 0 || item.frozen !== 0) && !isOnlyFromHere('home')) {
      const { fresh, frozen, product: { unit } } = item;
      const amount = fresh === null || frozen === null ? '' : write(amountOf(forEyes(fresh + frozen, unit), unit)!);
      facts.push({ ...(isOnlyFrozen(item) ? { Icon: Snowflake, color: c.frozenIcon } : { Icon: House, color: c.goodIcon }), amount, spoken: t('home_has', { amount }).trim() });
    }
    return facts;
  };
}

export function Already({ facts }: { facts: Fact[] }) {
  if (facts.length === 0) return null;
  return (
    <View style={s.row}>
      {facts.map(({ Icon, color, amount, spoken }) => (
        <View key={spoken} accessible accessibilityLabel={spoken} style={s.fact}>
          <Icon size={16} color={color} strokeWidth={2.2} />
          {!!amount && <Text variant="subheadline" color="onSurfaceMuted">{amount}</Text>}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
