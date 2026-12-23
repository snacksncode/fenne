import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { groupBy } from 'remeda';
import { DateMark } from '@/components/menu/date-mark';
import { DishPhoto } from '@/components/menu/dish-photo';
import { useDayTitle } from '@/components/menu/use-day-title';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { FormPage } from '@/components/native/form-page';
import { Row } from '@/components/native/row';
import { Placed, Section } from '@/components/native/section';
import { RowSkeleton } from '@/components/native/skeleton';
import { Empty, Pending } from '@/components/native/states';
import { GROUP_SPACE, MARGIN, rowHeight } from '@/constants/design';
import { mealsAheadQuery, useMealOfDay, type MealDTO } from '@/data/meals';
import { useToday } from '@/hooks/use-today';

/** The meals of other days, to change places with. */
export default function SwapMealScreen() {
  const { t } = useTranslation('meals');
  const { date, meal: mealId } = useLocalSearchParams<{ date: string; meal: string }>();
  const router = useRouter();
  const dayTitle = useDayTitle();
  const { swap } = useMealChanges();
  const meal = useMealOfDay(date, Number(mealId));
  const ahead = useQuery(mealsAheadQuery(useToday()));
  const others = groupBy(
    (ahead.data ?? []).filter((other) => other.date !== date),
    (other) => other.date
  );
  const days = Object.keys(others).sort();
  /** The rows can still be touched while the screen slides away. */
  const isChosen = useRef(false);
  const swapWith = async (other: MealDTO) => {
    if (!meal || isChosen.current) return;
    isChosen.current = true;
    router.back();
    // From the recipe of the meal back to the Menu.
    if ((await swap(meal, other)) && router.canDismiss()) router.dismissAll();
  };
  return (
    <FormPage title={t('swap')}>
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
                onPress={() => void swapWith(other)}
              />
            ))}
          </Section>
          <View accessible accessibilityRole="header" accessibilityLabel={dayTitle(day)} style={styles.date}>
            <DateMark date={day} />
          </View>
        </View>
      ))}
      {!ahead.data ? (
        <Pending
          query={ahead}
          what={t('others_not_loaded')}
          skeleton={<Waiting />}
        />
      ) : (
        !days.length && <Empty symbol="calendar" text={t('nothing_to_swap')} detail={t('nothing_to_swap_detail')} />
      )}
    </FormPage>
  );
}

/** Most days have one meal. */
function Waiting() {
  const { t } = useTranslation();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t('loading')}>
      {Array.from({ length: 6 }, (_, index) => (
        <View key={index} style={{ paddingTop: GROUP_SPACE }}>
          <Placed isFirst isLast>
            <RowSkeleton start="date" hasDetail index={index} />
          </Placed>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  date: { position: 'absolute', top: GROUP_SPACE, left: MARGIN, height: rowHeight.meal, justifyContent: 'center' },
});
