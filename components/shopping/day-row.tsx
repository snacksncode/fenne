import { useTranslation } from 'react-i18next';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { SystemIcon } from '@/components/native/system-icon';
import { formatDayRange } from '@/date-tools';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** The days that the shopping is for, on the first of its screens. */
export function DayRow({ until }: { until: string }) {
  const { i18n } = useTranslation();
  const today = useToday();
  const { present } = useSheets();
  return (
    <Section>
      <Row
        name={formatDayRange(today, until, i18n.language)}
        leading={<SystemIcon of="calendar" size={22} color="labelMuted" />}
        isLink
        onPress={() => void present('shopping-day')}
      />
    </Section>
  );
}
