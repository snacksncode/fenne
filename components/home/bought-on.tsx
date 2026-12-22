import { useTranslation } from 'react-i18next';
import { capitalize } from 'remeda';
import { useStockWords } from '@/components/home/use-stock-words';
import { Row } from '@/components/native/row';
import { daysUntil, formatDay, getDaysAround } from '@/date-tools';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** The day something was bought, from which its time counts. */
export function BoughtOn({ since, onChange }: { since: string | undefined; onChange: (day: string) => void }) {
  const { t, i18n } = useTranslation('home');
  const today = useToday();
  const { present } = useSheets();
  const { relative } = useStockWords();
  const day = since ?? today;
  const name = (value: string) => (daysUntil(value, today) >= -1 ? relative(value) : formatDay(value, i18n.language));
  const choose = async () => {
    const days = getDaysAround(today, 1, 0).filter((other) => other <= today).reverse();
    const options = (days.includes(day) ? days : [...days, day]).map((value) => ({ value, label: capitalize(name(value)) }));
    const chosen = await present('choice', { data: { title: t('bought_on'), options, value: day } });
    if (chosen) onChange(chosen);
  };
  return <Row name={t('bought_on')} value={relative(day)} isLink onPress={() => void choose()} />;
}
