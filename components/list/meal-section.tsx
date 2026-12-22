import { useTranslation } from 'react-i18next';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import type { ListItemDTO } from '@/data/list';
import { formatRelativeDay } from '@/date-tools';
import { useToday } from '@/hooks/use-today';

type Props = {
  meals: ListItemDTO['meals'];
  onOpen: (recipeId: number) => void;
  /** How much of it a recipe takes. With it the day goes to a second line. */
  amountIn?: (recipeId: number) => string | undefined;
};

/** The meals that something is for, each with its day. */
export function MealSection({ meals, onOpen, amountIn }: Props) {
  const { t } = useTranslation(['common', 'list']);
  const today = useToday();
  if (!meals.length) return null;
  return (
    <Section title={t('list:for_meals')}>
      {meals.map(({ id, name, date, recipe_id }) => {
        const day = formatRelativeDay(date, today, t);
        return (
          <Row
            key={id}
            name={name.trim()}
            detail={amountIn && day}
            value={!amountIn ? day : recipe_id === null ? undefined : amountIn(recipe_id)}
            // The name of a deleted recipe stays, but there is nothing to open.
            isLink={recipe_id !== null}
            onPress={recipe_id === null ? undefined : () => onOpen(recipe_id)}
          />
        );
      })}
    </Section>
  );
}
