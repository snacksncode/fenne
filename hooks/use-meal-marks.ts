import { useTranslation } from 'react-i18next';
import { countBy, mapValues } from 'remeda';

/** The dots of a calendar: how many meals each day has. */
export function useMealMarks(meals: { date: string }[] = []): Record<string, string> {
  const { t } = useTranslation('common');
  return mapValues(
    countBy(meals, ({ date }) => date),
    (count) => t('meals', { count })
  );
}
