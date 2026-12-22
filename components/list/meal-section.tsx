import { useTranslation } from 'react-i18next';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import type { ListItemDTO } from '@/data/list';
import { formatRelativeDay } from '@/date-tools';
import { useToday } from '@/hooks/use-today';

type Props = { meals: ListItemDTO['meals']; onOpen: (recipeId: number) => void };

/** The meals that something is for, each with its day. */
export function MealSection({ meals, onOpen }: Props) {
  const { t } = useTranslation(['common', 'list']);
  const today = useToday();
  return (
    <Section title={t('list:for_meals')}>
      {meals.map(({ id, name, date, recipe_id }) => (
        <Row
          key={id}
          name={name.trim()}
          value={formatRelativeDay(date, today, t)}
          // The name of a deleted recipe stays, but there is nothing to open.
          isLink={recipe_id !== null}
          onPress={recipe_id === null ? undefined : () => onOpen(recipe_id)}
        />
      ))}
    </Section>
  );
}
