import { useState } from 'react';
import { View } from 'react-native';
import { Directions, GestureDetector, useCompetingGestures, useFlingGesture } from 'react-native-gesture-handler';
import { countBy } from 'remeda';
import { Calendar } from '@/components/calendar/calendar';
import { useMeals } from '@/data/meals';
import { getMonthRange, shiftMonth } from '@/date-tools';

type Props = { month: string; selected?: string; onSelect: (day: string) => void };

/** The calendar with what is planned. Months change with the arrows or a swipe. */
export function MonthCalendar({ month: initialMonth, selected, onSelect }: Props) {
  const [month, setMonth] = useState(initialMonth);
  const { from, to } = getMonthRange(month);
  const { data: meals = [] } = useMeals(from, to);
  const turn = (by: number) => setMonth((current) => shiftMonth(current, by));
  const swipe = useCompetingGestures(
    useFlingGesture({ direction: Directions.LEFT, runOnJS: true, onActivate: () => turn(1) }),
    useFlingGesture({ direction: Directions.RIGHT, runOnJS: true, onActivate: () => turn(-1) })
  );
  return (
    <GestureDetector gesture={swipe}>
      <View>
        <Calendar
          month={month}
          onMonthChange={setMonth}
          selected={selected}
          onSelect={onSelect}
          meals={countBy(meals, ({ date }) => date)}
        />
      </View>
    </GestureDetector>
  );
}
