import { createElement } from 'react';
import { Mark } from '@/components/native/mark';
import { useMealTime } from '@/components/menu/meal-times';
import { MARK } from '@/constants/design';
import type { MealCategory } from '@/data/recipes';

/** The colorful mark of a time of the day. Only a picture, so what is around it has to say the word. */
export function MealTile({ category, size = MARK }: { category: MealCategory; size?: number }) {
  const { icon, background, color } = useMealTime(category);
  return (
    <Mark size={size} background={background}>
      {createElement(icon, { size: size * 0.6, color, strokeWidth: 2.2 })}
    </Mark>
  );
}
