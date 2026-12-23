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
import { Placed } from '@/components/native/section';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { axis, GROUP_SPACE, MARGIN, rowHeight } from '@/constants/design';
import { formatMonth } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { haptics } from '@/lib/haptics';

/** A day of the Menu: its date on the left and its meals next to it. */
export function DayRow({ day: { date, meals }, isFirst, onAdd }: { day: Day; isFirst: boolean; onAdd: () => void }) {
  const { t, i18n } = useTranslation('meals');
  const styles = useStyles();
  const today = useToday();
  const dayTitle = useDayTitle();
  const { style, day, onDayLayout, onDateLayout } = useStickyDate();
  return (
    <View style={[styles.space, isFirst && styles.first]}>
      {date.endsWith('-01') && !isFirst && (
        <Text variant="section" color="labelMuted" accessibilityRole="header" style={styles.month}>
          {capitalize(formatMonth(date, i18n.language, date))}
        </Text>
      )}
      <View onLayout={onDayLayout}>
        {meals.map((meal, index) => (
          <Placed key={meal.id} isFirst={index === 0} isLast={index === meals.length - 1}>
            <MealRow meal={meal} isPast={date < today} day={day} />
          </Placed>
        ))}
        {!meals.length &&
          (date < today ? (
            <View style={{ height: rowHeight.empty }} />
          ) : (
            <Row start="date" height="empty" name={t('add')} isMuted onPress={onAdd} />
          ))}
        <Animated.View onLayout={onDateLayout} style={[styles.date, style]}>
          <Touch
            accessibilityLabel={`${dayTitle(date)}, ${t('add')}`}
            onPress={() => {
              haptics.tap();
              onAdd();
            }}
            style={[styles.touch, { minHeight: meals.length ? rowHeight.meal : rowHeight.empty }]}
          >
            <DateMark date={date} />
          </Touch>
        </Animated.View>
      </View>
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
