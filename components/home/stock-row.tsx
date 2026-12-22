import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useStockWords, type StockPart } from '@/components/home/use-stock-words';
import { mealsAhead } from '@/components/list/arrange';
import { NearestMeals } from '@/components/list/nearest-meals';
import { ListRow } from '@/components/ui/list-row';
import { Text } from '@/components/ui/text';
import type { HomeItemDTO } from '@/data/home';
import { useToday } from '@/hooks/use-today';

type Props = { item: HomeItemDTO; part: StockPart; isInSheet?: boolean; onPress?: () => void };

/** How much there is, what it waits for and how much of it is free. */
export function StockRow({ item, part, isInSheet, onPress }: Props) {
  const router = useRouter();
  const { t } = useTranslation('home');
  const today = useToday();
  const { age, amount, free } = useStockWords();
  const { id, name } = item.product;
  // Meals take the fresh part first, so they are written there. The frozen part has no date of its own.
  const isMain = part === 'fresh' || item.fresh === 0;
  const isUnknown = item[part] === null;
  const meals = isMain ? mealsAhead(item, today) : [];
  const bought = part === 'fresh' && age(item);
  return (
    <ListRow
      isInSheet={isInSheet}
      name={name}
      detail={
        meals.length ? (
          <Text variant="detail" color="textMuted" style={{ marginTop: 2 }}>
            {t('for')} <NearestMeals meals={meals} most={1} />
          </Text>
        ) : (
          bought || undefined
        )
      }
      amount={isUnknown ? undefined : amount(item, part)}
      // The date stands in for an unknown amount, unless it is already under the name.
      amountDetail={(isUnknown ? meals.length > 0 && bought : isMain && free(item)) || undefined}
      onPress={onPress ?? (() => router.push({ pathname: '/product/[id]', params: { id } }))}
    />
  );
}
