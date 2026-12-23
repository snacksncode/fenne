import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { groupBy } from 'remeda';
import { DateMark } from '@/components/menu/date-mark';
import { DishPhoto } from '@/components/menu/dish-photo';
import { useDayTitle } from '@/components/menu/use-day-title';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { Empty, Pending } from '@/components/native/states';
import { GROUP_SPACE, MARGIN, rowHeight } from '@/constants/design';
import { mealsAheadQuery } from '@/data/meals';
import { SurfaceContext } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** The meals of other days, to change places with. */
export function SwapSheet({ data: { meal } }: SheetProps<'meal-swap'>) {
  const { t } = useTranslation('meals');
  const dayTitle = useDayTitle();
  const { dismiss } = useSheets();
  const ahead = useQuery(mealsAheadQuery(useToday()));
  const others = groupBy(
    (ahead.data ?? []).filter(({ date }) => date !== meal.date),
    ({ date }) => date
  );
  const days = Object.keys(others).sort();
  return (
    <Sheet title={t('swap')}>
      <SurfaceContext value="openSheet">
        {days.map((day) => (
          <View key={day}>
            <Section>
              {others[day].map((other) => (
                <Row
                  key={other.id}
                  start="date"
                  height="meal"
                  name={other.name.trim()}
                  detail={t(`categories.${other.category}`).toLocaleLowerCase()}
                  trailing={<DishPhoto recipeId={other.recipe_id} />}
                  onPress={() => void dismiss('meal-swap', other)}
                />
              ))}
            </Section>
            <View accessible accessibilityRole="header" accessibilityLabel={dayTitle(day)} style={styles.date}>
              <DateMark date={day} />
            </View>
          </View>
        ))}
      </SurfaceContext>
      {!ahead.data ? (
        <Pending query={ahead} />
      ) : (
        !days.length && <Empty symbol="calendar" text={t('nothing_to_swap')} />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  date: { position: 'absolute', top: GROUP_SPACE, left: MARGIN, height: rowHeight.meal, justifyContent: 'center' },
});
