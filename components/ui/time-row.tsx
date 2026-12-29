import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import type { LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Row } from '@/components/ui/rows';
import { useColors } from '@/hooks/use-styles';
import { partsOf, timeOf } from '@/lib/clock';

export type TimeRowProps = { name: string; Icon: LucideIcon; iconColor?: string; onPress?: () => void; time?: string; onChange: (time: string) => void; detail?: string; isBusy?: boolean };

const dateOf = (time: string) => {
  const { hour, minute } = partsOf(time);
  return new Date(new Date().setHours(hour, minute, 0, 0));
};

export function TimeRow({ time, onChange, ...row }: TimeRowProps) {
  const { t } = useTranslation();
  const c = useColors();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  const choose = (_event: unknown, date: Date) => {
    close();
    const next = timeOf(date.getHours(), date.getMinutes());
    if (next !== time) onChange(next);
  };
  if (!time || row.isBusy || row.detail) return <Row {...row} value={time} />;
  return (
    <>
      <Row {...row} value={time} leads="open" isOpen={isOpen} onPress={() => setIsOpen(true)} />
      {isOpen && <DateTimePicker mode="time" is24Hour value={dateOf(time)} accentColor={c.accentIcon} onValueChange={choose} onDismiss={close} positiveButton={{ label: t('ok') }} negativeButton={{ label: t('close') }} />}
    </>
  );
}
