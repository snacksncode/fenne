import { useTranslation } from 'react-i18next';
import { useSaveAndClose } from '@/components/products/use-changes';
import { Button } from '@/components/ui/button';
import { Chips } from '@/components/ui/chips';
import { SettingRow } from '@/components/ui/setting-row';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { useMe, useUpdateMe, type MeDTO } from '@/data/account';
import { showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

/** From 06:00 to 23:00. */
const HOURS = Array.from({ length: 18 }, (_, index) => `${index + 6}:00`.padStart(5, '0'));

/** When the person hears about tomorrow's meals. */
export function ReminderTime({ me: { reminder_time } }: { me: MeDTO }) {
  const { t } = useTranslation('account');
  const { present } = useSheets();
  const when = t('day_before', { time: reminder_time });
  return (
    <SettingRow label={t('reminders')}>
      <Button
        variant="secondary"
        title={when}
        accessibilityLabel={`${t('reminders')}: ${when}`}
        onPress={() => void present('reminder-time')}
      />
    </SettingRow>
  );
}

export function ReminderTimeSheet() {
  const { t } = useTranslation('account');
  const { data: me } = useMe();
  const { mutateAsync: update, isPending, variables } = useUpdateMe();
  const { run, error } = useSaveAndClose();
  if (!me) return null;
  const save = async (reminder_time: string) => {
    await update({ reminder_time });
    showMessage({ text: t('reminders_changed'), undo: () => update({ reminder_time: me.reminder_time }) });
  };
  return (
    <Sheet title={t('reminder_time')}>
      <Chips
        isWrapped
        options={HOURS.map((hour) => ({ value: hour, label: hour }))}
        value={(isPending && variables.reminder_time) || me.reminder_time}
        onChange={(hour) => void run(() => save(hour))}
      />
      {error && (
        <Text variant="detail" color="danger" accessibilityLiveRegion="assertive" style={{ paddingTop: 12 }}>
          {error}
        </Text>
      )}
    </Sheet>
  );
}
