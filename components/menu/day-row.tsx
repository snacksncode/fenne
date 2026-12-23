import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { capitalize } from 'remeda';
import type { Day } from '@/components/menu/arrange';
import { DateMark } from '@/components/menu/date-mark';
import { AIR, useStickyDate } from '@/components/menu/day-scroll';
import { MealRow } from '@/components/menu/meal-row';
import { useDayTitle } from '@/components/menu/use-day-title';
import { Row } from '@/components/native/row';
import { INSET, Placed } from '@/components/native/section';
import { RowSkeleton } from '@/components/native/skeleton';
import { Failed } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { axis, GROUP_SPACE, MARGIN, rowHeight } from '@/constants/design';
import { formatMonth } from '@/date-tools';
import { useDelayed } from '@/hooks/use-delayed';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { haptics } from '@/lib/haptics';

type Props = {
  day: Day;
  isFirst: boolean;
  /** Why the meals of this day and the next ones are not here. */
  failure?: { error: Error; retry: () => unknown };
  onAdd: () => void;
};

/** A day of the Menu: its date on the left and its meals next to it. Only the meals are ever waited for. */
export function DayRow({ day: { date, meals, isFailed }, isFirst, failure, onAdd }: Props) {
  const { t, i18n } = useTranslation('meals');
  const styles = useStyles();
  const today = useToday();
  const dayTitle = useDayTitle();
  // Days that are still coming are as high as those with a meal.
  const height = meals?.length || (!meals && !isFailed) ? 'meal' : 'empty';
  const { style, day, onDayLayout, onDateLayout } = useStickyDate();
  return (
    <View style={[styles.space, isFirst && styles.first]}>
      {date.endsWith('-01') && !isFirst && (
        <Text variant="section" color="labelMuted" accessibilityRole="header" style={styles.month}>
          {capitalize(formatMonth(date, i18n.language, date))}
        </Text>
      )}
      {failure && <Failed isSmall error={failure.error} what={t('not_loaded')} onRetry={failure.retry} />}
      <View onLayout={onDayLayout}>
        {/* A list uses its rows again, and another day must not inherit the waiting of the previous one. */}
        <Waited key={date} index={Number(date.slice(-2))} isOn={!meals && !isFailed}>
          {meals?.map((meal, index) => (
            <Placed key={meal.id} isFirst={index === 0} isLast={index === meals.length - 1}>
              <MealRow meal={meal} isPast={date < today} day={day} />
            </Placed>
          ))}
          {!meals?.length &&
            (!meals || date < today ? (
              <View style={{ height: rowHeight[height] }} />
            ) : (
              <Row start="date" height="empty" name={t('add')} isMuted onPress={onAdd} />
            ))}
        </Waited>
        <Animated.View onLayout={onDateLayout} style={[styles.date, style]}>
          <Touch
            accessibilityLabel={`${dayTitle(date)}, ${t('add')}`}
            onPress={() => {
              haptics.tap();
              onAdd();
            }}
            style={[styles.touch, { minHeight: rowHeight[height] }]}
          >
            <DateMark date={date} />
          </Touch>
        </Animated.View>
      </View>
    </View>
  );
}

/** The place of the meals until they are here, next to a date that is already known. */
function Waited({ index, isOn, children }: { index: number; isOn: boolean; children: ReactNode }) {
  if (!useDelayed(isOn)) return children;
  return (
    <View style={{ paddingLeft: axis.date - INSET }}>
      <Placed isFirst isLast>
        <RowSkeleton height="meal" hasPhoto index={index} />
      </Placed>
    </View>
  );
}

const useStyles = createStyles(() => ({
  space: { paddingBottom: GROUP_SPACE },
  first: { paddingTop: AIR },
  month: { paddingTop: 8, paddingBottom: 12, paddingLeft: axis.date, paddingRight: MARGIN },
  date: { position: 'absolute', top: 0, left: 0 },
  touch: { width: axis.date, paddingLeft: MARGIN, justifyContent: 'center' },
}));
