import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { daysToArrange } from '@/components/menu/arrange';
import { ArrangeBoard } from '@/components/menu/arrange-board';
import { useMenuMonths } from '@/components/menu/use-menu-months';
import { Failed } from '@/components/native/states';
import { CloseButton } from '@/components/ui/bars';
import { PageHeader, usePageTop } from '@/components/ui/page';
import { mealKey, type MealDTO } from '@/data/meals';
import { monthOfDay, toDayNumber } from '@/date-tools';
import { useColors } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { go } from '@/lib/navigation';

/** Moves dishes to other days. `marked` is the one that it was opened from. */
export default function ArrangeScreen() {
  const c = useColors();
  const { t } = useTranslation('meals');
  const params = useLocalSearchParams<{ date?: string; marked?: string }>();
  const today = useToday();
  const [{ date, days }] = useState(() => {
    const day = params.date ?? today;
    return { date: day, days: daysToArrange(day) };
  });
  const [first, last] = [days[0]!, days.at(-1)!].map((day) => monthOfDay(toDayNumber(day))) as [number, number];
  const { mealsOf, failureOf } = useMenuMonths(Array.from({ length: last - first + 1 }, (_, index) => first + index));
  const pageTop = usePageTop();
  const still = useSharedValue(0);

  const planned = days.map(mealsOf);
  const failure = days.map(failureOf).find((one) => one);
  // Nothing moves here when somebody else changes the Menu.
  const [start, setStart] = useState<MealDTO[]>();
  if (!start && planned.every((meals) => meals)) setStart(planned.flatMap((meals) => meals!));

  if (start) return <ArrangeBoard days={days} date={date} start={start} marked={params.marked === undefined ? undefined : mealKey(Number(params.marked))} />;
  return (
    <View onAccessibilityEscape={go.back} style={{ flex: 1, backgroundColor: c.page, paddingTop: pageTop }}>
      {failure && <Failed error={failure.error} what={t('not_loaded')} onRetry={failure.retry} />}
      <PageHeader isCompact title={t('arrange')} scrolled={still} right={<CloseButton />} />
    </View>
  );
}
