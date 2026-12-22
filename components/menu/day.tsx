import { useAtomValue } from 'jotai';
import { Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { capitalize } from 'remeda';
import { dragAtom } from '@/components/menu/drag';
import { MealRow } from '@/components/menu/meal-row';
import { useMenuSheets } from '@/components/menu/use-menu-sheets';
import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import { GUTTER, radius } from '@/constants/layout';
import { useDayMeals } from '@/data/meals';
import { formatDay, parseISO } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';

/** One day of the Menu: its date on the left, the dishes on the right. */
export function Day({ date }: { date: string }) {
  const { t, i18n } = useTranslation(['meals', 'common']);
  const styles = useStyles();
  const today = useToday();
  const { data: meals } = useDayMeals(date);
  const { pickDish } = useMenuSheets();
  const target = useAtomValue(dragAtom)?.target;
  const isTarget = target?.date === date && !target.meal;

  const isToday = date === today;
  const isPast = date < today;
  const name = formatDay(date, i18n.language);
  const add = () => void pickDish(date);
  return (
    <View style={styles.day}>
      {isTarget && <View style={styles.target} />}
      <View style={styles.side}>
        <View accessible accessibilityRole="header" accessibilityLabel={isToday ? `${t('today')}, ${name}` : name} style={styles.date}>
          <Text variant="label" color={isToday ? 'text' : 'textMuted'} maxFontSizeMultiplier={1.2}>
            {isToday ? capitalize(t('today')) : t('common:weekdays').split(' ')[(parseISO(date).getDay() + 6) % 7]}
          </Text>
          <View style={[styles.circle, isToday && styles.today]}>
            <Text
              variant="title"
              color={isToday ? 'onText' : isPast ? 'textMuted' : 'text'}
              maxFontSizeMultiplier={1.3}
              style={styles.number}
            >
              {parseISO(date).getDate()}
            </Text>
          </View>
        </View>
        <IconButton variant="plain" icon={Plus} label={`${t('add')}, ${name}`} onPress={add} style={styles.add} />
      </View>
      <View style={styles.meals}>
        {meals?.map((meal) => <MealRow key={meal.id} meal={meal} isPast={isPast} />)}
        {/* An empty day can be touched anywhere. */}
        {meals?.length === 0 && <Pressable accessible={false} onPress={add} style={styles.empty} />}
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  day: { flexDirection: 'row', gap: 14, paddingLeft: GUTTER, paddingRight: 8 },
  side: { width: 48, alignItems: 'center' },
  date: { alignItems: 'center', paddingTop: 10 },
  circle: { minWidth: 38, minHeight: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  today: { backgroundColor: colors.text },
  add: { marginVertical: -6 },
  number: { fontVariant: ['tabular-nums'] },
  meals: { flex: 1, paddingVertical: 4, borderTopWidth: 1, borderTopColor: colors.line },
  empty: { flex: 1 },
  target: { position: 'absolute', inset: 4, left: 10, borderRadius: radius.card, borderCurve: 'continuous', backgroundColor: colors.fill },
}));
