import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { capitalize, groupBy, unique } from 'remeda';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Sheet } from '@/components/ui/sheet';
import { Pending } from '@/components/ui/states';
import { mealsAheadQuery } from '@/data/meals';
import { useShopping, useShoppingChanges } from '@/data/shopping';
import { formatDay } from '@/date-tools';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** The planned days with their meals. A day without meals would change nothing. */
export function DaySheet() {
  const { t, i18n } = useTranslation('shopping');
  const today = useToday();
  const { dismiss } = useSheets();
  const { until } = useShopping({ isSheet: true });
  const { setUntil } = useShoppingChanges();
  const meals = useQuery(mealsAheadQuery(today));
  return (
    <Sheet title={t('until_when')}>
      {!meals.data && <Pending query={meals} />}
      {Object.entries(groupBy(meals.data ?? [], ({ date }) => date)).map(([day, planned]) => (
        <ListRow
          key={day}
          isInSheet
          name={capitalize(formatDay(day, i18n.language))}
          detail={unique(planned.map(({ name }) => name)).join(', ')}
          trailing={day === until && <Icon of={Check} />}
          onPress={() => {
            setUntil(day);
            void dismiss('shopping-day');
          }}
        />
      ))}
    </Sheet>
  );
}
