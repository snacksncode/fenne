import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { capitalize } from 'remeda';
import { DateMark } from '@/components/menu/date-mark';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { Pills } from '@/components/native/pills';
import { Row } from '@/components/native/row';
import { RowFrame, Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { Failed } from '@/components/native/states';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { axis, MARGIN, rowHeight } from '@/constants/design';
import { CATEGORIES, useMeals } from '@/data/meals';
import { formatNearDay, getNextDays, shiftMonth } from '@/date-tools';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { haptics } from '@/lib/haptics';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** Puts a recipe in the Menu. Touching a day is enough. */
export function PlanSheet({ data: { recipe } }: SheetProps<'recipe-plan'>) {
  const { t } = useTranslation(['recipes', 'meals']);
  const today = useToday();
  const { dismiss } = useSheets();
  const { add } = useMealChanges();
  const planned = useMeals(today, shiftMonth(today, 3));
  const meals = planned.data ?? [];
  // The query forgets its error while it tries again.
  const [failure, setFailure] = useState<Error | null>(null);
  if (planned.error && planned.error !== failure) setFailure(planned.error);
  const [category, setCategory] = useState(recipe.meal_types[0] ?? 'lunch');
  const isLargeText = useLargeText();
  // In the largest text a week would not leave room for the way to the next days.
  const first = isLargeText ? 5 : 7;
  const [weeks, setWeeks] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);

  // Two quick touches come before the first one is drawn.
  const isSaving = useRef(false);

  const plan = async (date: string) => {
    if (isSaving.current) return;
    isSaving.current = true;
    setChosen(date);
    const isSaved = await add(recipe.name, { date, category, recipe_id: recipe.id });
    if (isSaved) void dismiss('recipe-plan', true);
    else {
      isSaving.current = false;
      setChosen(null);
    }
  };
  return (
    <Sheet title={t('to_menu')}>
      <View style={{ paddingTop: 16 }}>
        <Pills
          pills={CATEGORIES.map((value) => ({
            label: capitalize(t(`meals:categories.${value}`)),
            isChosen: value === category,
            onPress: () => setCategory(value),
          }))}
        />
      </View>
      <Section>
        {getNextDays(today, first + weeks * 7).map((day) => (
          <Day
            key={day}
            date={day}
            // What is already there, so that nothing is planned twice.
            planned={meals.filter(({ date }) => date === day).map(({ name }) => name.trim())}
            isChosen={chosen === day}
            onPress={() => void plan(day)}
          />
        ))}
        {weeks < 7 && <Row name={t('later_days')} start="date" onPress={() => setWeeks(weeks + 1)} />}
      </Section>
      {/* Under the days, so that they do not move and can still be chosen. */}
      {!planned.data && failure && (
        <Failed isSmall error={failure} what={t('menu_failed')} onRetry={() => planned.refetch()} />
      )}
    </Sheet>
  );
}

type DayProps = { date: string; planned: string[]; isChosen: boolean; onPress: () => void };

function Day({ date, planned, isChosen, onPress }: DayProps) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const today = useToday();
  const isLargeText = useLargeText();
  return (
    <RowFrame lineStart={axis.date}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[formatNearDay(date, today, i18n.language, t), ...planned].join(', ')}
        onPress={() => {
          haptics.tap();
          onPress();
        }}
        style={({ pressed }) => [styles.day, pressed && styles.pressed]}
      >
        <View style={styles.date}>
          <DateMark date={date} />
        </View>
        <Text
          variant="subheadline"
          color="labelMuted"
          numberOfLines={isLargeText ? undefined : 1}
          maxFontSizeMultiplier={2}
          style={styles.dishes}
        >
          {planned.join(', ')}
        </Text>
        <SystemIcon of={isChosen ? 'check' : 'add'} color="labelMuted" />
      </Pressable>
    </RowFrame>
  );
}

const useStyles = createStyles((colors) => ({
  day: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: rowHeight.meal,
    paddingVertical: 8,
    paddingHorizontal: MARGIN,
  },
  pressed: { backgroundColor: colors.cellPressed },
  date: { width: axis.date - MARGIN },
  dishes: { flex: 1, paddingRight: 12 },
}));
