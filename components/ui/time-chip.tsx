import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { type PressableProps, StyleSheet } from 'react-native';
import { mealIcons } from '@/components/ui/meal-icons';
import { Glass } from '@/components/native/glass';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import type { MealCategory } from '@/data/recipes';
import { useMealColors } from '@/hooks/use-styles';

/** The height of a pill, less than a finger needs. */
export const PILL = 32;
/** What is added above and under it, so that it can be touched. */
export const AROUND = { top: 6, bottom: 6 };

type Props = { time: MealCategory; /** When it is a button. */ touch?: Omit<PressableProps, 'style' | 'children' | 'onPressIn' | 'onPressOut'>; /** What touching it does. */ sign?: ReactNode };

/** A time of the day, the same on every page, also where it is changed. */
export function TimeChip({ time, touch, sign }: Props) {
  const { t } = useTranslation('meals');
  const { onTile, selected, onSelected, selectedOutline } = useMealColors()[time];
  const Icon = mealIcons[time];
  const inside = (
    <>
      <Icon size={16} color={onTile} strokeWidth={2.2} />
      <Text variant="section" style={{ color: onSelected }}>{t(`categories.${time}`)}</Text>
      {sign}
    </>
  );
  const look = { tint: selected, edge: selectedOutline, style: [s.chip, !!sign && s.signed] };
  return touch ? <GlassTouch hitSlop={AROUND} {...touch} {...look}>{inside}</GlassTouch> : <Glass {...look}>{inside}</Glass>;
}

const s = StyleSheet.create({
  chip: { minHeight: PILL, borderRadius: PILL / 2, paddingVertical: 4, paddingLeft: 9, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  signed: { paddingRight: 9 },
});
