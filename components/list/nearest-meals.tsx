import { useTranslation } from 'react-i18next';
import { together } from '@/components/list/quantity';
import { Text } from '@/components/ui/text';
import type { ListItemDTO } from '@/data/list';
import { formatRelativeDay } from '@/date-tools';
import { useToday } from '@/hooks/use-today';

type Props = {
  /** From `mealsAhead`. */
  meals: ListItemDTO['meals'];
  /** How many are written with their day. The rest is only counted. */
  most?: number;
  /** Better bought later, so the day stands out. */
  isLater?: boolean;
};

/** What something is for and when: "curry jutro, sałatka za 3 dni i jeszcze 1". */
export function NearestMeals({ meals, most = 2, isLater = false }: Props) {
  const { t } = useTranslation(['common', 'list']);
  const today = useToday();
  const shown = meals.slice(0, isLater ? 1 : most).map(({ name, date }) => ({
    name: decapitalize(name),
    day: together(formatRelativeDay(date, today, t)),
  }));
  const hidden = meals.length - shown.length;
  // "curry jutro", but "ryba z ryżem, za 4 dni"
  const isApart = isLater || (meals.length === 1 && /\d/.test(shown[0].day));
  return (
    <Text variant="detail" color="textMuted">
      {shown.map(({ name, day }, index) => (
        <Text key={index} variant="detail" color="textMuted">
          {index > 0 && ', '}
          {name}
          {isApart ? ', ' : ' '}
          <Text variant={isLater ? 'label' : 'detail'} color={isLater ? 'success' : 'textMuted'}>
            {day}
          </Text>
        </Text>
      ))}
      {hidden > 0 && ` ${t('list:and_more', { count: hidden })}`}
    </Text>
  );
}

/** In the middle of a sentence. "BBQ" stays as it is. */
const decapitalize = (name: string) => (/^\p{Lu}\p{Ll}/u.test(name) ? name[0].toLowerCase() + name.slice(1) : name);
