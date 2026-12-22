import { useRouter } from 'expo-router';
import { Check, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { daysToWait, mealsAhead } from '@/components/list/arrange';
import { NearestMeals } from '@/components/list/nearest-meals';
import { packOf, quantityText } from '@/components/list/quantity';
import { useAmounts } from '@/components/products/amounts';
import { asListRow, useBought } from '@/components/shopping/words';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Text } from '@/components/ui/text';
import { useShoppingChanges, type BuyItem } from '@/data/shopping';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** Something to buy. Unticked, it waits for the next shopping; the rest is in the sheet behind the arrow. */
export function BuyRow({ item }: { item: BuyItem }) {
  const { t } = useTranslation(['shopping', 'list']);
  const styles = useStyles();
  const router = useRouter();
  const { present } = useSheets();
  const { format } = useAmounts();
  const { setChosen } = useShoppingChanges();
  const { product: { id, name }, isChosen, isEnough, isDone } = item;
  const details = t('list:details', { name });

  if (isDone) {
    const open = () => router.push({ pathname: '/product/[id]', params: { id } });
    return (
      <ListRow
        name={name}
        detail={t('done')}
        isMuted
        leading={<View style={styles.done}><Icon of={Check} color="outline" /></View>}
        action={{ icon: ChevronRight, label: details, onPress: open }}
        onPress={open}
      />
    );
  }
  return (
    <ListRow
      name={name}
      detail={<Reason item={item} />}
      // Stays when unticked, so that the row keeps its height.
      amount={isEnough ? undefined : quantityText(asListRow(item), format)}
      check={{ isChecked: isChosen }}
      isMuted={!isChosen}
      action={{ icon: ChevronRight, label: details, onPress: () => void present('shopping-buy', { data: { id, name } }) }}
      onPress={() => setChosen(id, !isChosen)}
    />
  );
}

/** What it is for and how much of it is needed, or when it was bought. */
function Reason({ item }: { item: BuyItem }) {
  const { t } = useTranslation(['shopping', 'list']);
  const { formatWhole } = useAmounts();
  const bought = useBought();
  const today = useToday();
  const row = asListRow(item);
  const meals = mealsAhead(row, today);
  const detail = (text: string) => <Text variant="detail" color="textMuted">{text}</Text>;

  return (
    <View style={{ marginTop: 2 }}>
      {item.isEnough ? (
        detail(t('enough_at_home'))
      ) : (
        <>
          {meals.length ? <NearestMeals meals={meals} isLater={daysToWait(row, today) > 0} /> : detail(bought(item))}
          {!!item.needed_amount && !packOf(row) && item.amount === null &&
            detail(t('list:needed', { amount: formatWhole(item.needed_amount, item.unit) }))}
        </>
      )}
    </View>
  );
}

const useStyles = createStyles(() => ({ done: { width: 34, alignItems: 'center' } }));
