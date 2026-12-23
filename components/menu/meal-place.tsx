import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { MealTile } from '@/components/menu/meal-tile';
import { useDayTitle } from '@/components/menu/use-day-title';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { MARGIN } from '@/constants/design';
import { CATEGORIES } from '@/data/meals';
import type { MealCategory } from '@/data/recipes';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { useSheets } from '@/lib/sheet-context';

type Props = {
  date: string;
  category: MealCategory;
  onMove: () => void;
  onCategoryChange: (category: MealCategory) => void;
};

/** When a meal is: the day and the time of the day, each to be changed with a touch. */
export function MealPlace({ date, category, onMove, onCategoryChange }: Props) {
  const { t } = useTranslation('meals');
  const styles = useStyles();
  const dayTitle = useDayTitle();
  const { present } = useSheets();
  const chooseCategory = async () => {
    const options = CATEGORIES.map((value) => ({
      value,
      label: t(`categories.${value}`),
      leading: <MealTile category={value} />,
    }));
    const chosen = await present('choice', { data: { title: t('category'), options, value: category } });
    const next = CATEGORIES.find((value) => value === chosen);
    if (next && next !== category) onCategoryChange(next);
  };
  return (
    // In one line also in the largest text. A touch does not wait for the keyboard to hide.
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      alwaysBounceHorizontal={false}
      keyboardShouldPersistTaps="handled"
      style={styles.line}
      contentContainerStyle={styles.place}
    >
      <Part label={t('day')} value={dayTitle(date)} onPress={onMove} />
      <Part
        label={t('category')}
        value={t(`categories.${category}`)}
        leading={<MealTile category={category} />}
        onPress={() => void chooseCategory()}
      />
    </ScrollView>
  );
}

type PartProps = { label: string; value: string; leading?: ReactNode; onPress: () => void };

function Part({ label, value, leading, onPress }: PartProps) {
  const styles = useStyles();
  return (
    <Touch
      accessibilityLabel={`${label}, ${value}`}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={[styles.part, !!leading && styles.withTile]}
    >
      {leading}
      <Text variant="section">{value}</Text>
      <SystemIcon of="expand" size={16} color="labelMuted" />
    </Touch>
  );
}

const useStyles = createStyles((colors) => ({
  // Only as high as its buttons, also next to a list.
  line: { flexGrow: 0, flexShrink: 0 },
  place: { gap: 8, paddingTop: 16, paddingHorizontal: MARGIN },
  part: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 16,
    paddingRight: 12,
    borderRadius: 22,
    backgroundColor: colors.control,
  },
  // As far from the round end as from the top.
  withTile: { gap: 8, paddingLeft: 10 },
}));
