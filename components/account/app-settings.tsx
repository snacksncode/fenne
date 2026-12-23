import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';
import { BusyRow, useWaitingRow } from '@/components/account/busy-row';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { SwitchRow } from '@/components/native/switch-row';
import { useAttempt } from '@/components/products/use-changes';
import { useMe, useUpdateMe, type Language, type MeDTO } from '@/data/account';
import { useAllowNotifications, useNotificationPermission } from '@/hooks/use-notifications';
import { chooseAppearance, savedAppearance, type AppearanceChoice } from '@/lib/appearance';
import { useSheets } from '@/lib/sheet-context';

const APPEARANCES: AppearanceChoice[] = ['auto', 'light', 'dark'];
const LANGUAGES: Record<Language, string> = { pl: 'Polski', en: 'English' };
/** From 06:00 to 23:00. */
const HOURS = Array.from({ length: 18 }, (_, index) => `${index + 6}:00`.padStart(5, '0'));

export function AppSettings() {
  const { t, i18n } = useTranslation('account');
  const { present } = useSheets();
  const [appearance, setAppearance] = useState(savedAppearance);
  const query = useMe();
  const waiting = useWaitingRow(query);
  const update = useUpdateMe();
  const attempt = useAttempt();
  const isAllowed = !!useNotificationPermission().data?.granted;
  const allow = useAllowNotifications();
  const me: Partial<MeDTO> = { ...query.data, ...(update.isPending && update.variables) };
  // The app already speaks it, also when the account could not be loaded.
  const language = me.language ?? (i18n.language as Language);

  /** Returns nothing when the sheet was closed without choosing. */
  const choose = async <Value extends string>(title: string, value: Value, options: { value: Value; label: string }[]) =>
    (await present('choice', { data: { title, value, options } })) as Value | undefined;
  const save = (details: Partial<Pick<MeDTO, 'language' | 'reminder_time'>>, what: string) =>
    void attempt(() => update.mutateAsync(details), what);

  const pickAppearance = async () => {
    const options = APPEARANCES.map((value) => ({ value, label: t(`appearances.${value}`) }));
    const chosen = await choose(t('appearance'), appearance, options);
    if (!chosen) return;
    chooseAppearance(chosen);
    setAppearance(chosen);
  };
  const pickLanguage = async () => {
    const options = (['pl', 'en'] as const).map((value) => ({ value, label: LANGUAGES[value] }));
    const chosen = await choose(t('language'), language, options);
    if (chosen) save({ language: chosen }, t('language_not_saved'));
  };
  const pickTime = async () => {
    const options = HOURS.map((value) => ({ value, label: value }));
    const time = await choose(t('reminder_time'), me.reminder_time ?? '', options);
    if (time) save({ reminder_time: time }, t('time_not_saved'));
  };

  return (
    <>
      <Section>
        <Row name={t('appearance')} value={t(`appearances.${appearance}`)} isLink onPress={() => void pickAppearance()} />
        <Row name={t('language')} value={LANGUAGES[language]} isLink onPress={() => void pickLanguage()} />
      </Section>
      <Section>
        {/* Only the phone's settings can take the permission back. */}
        <SwitchRow
          name={t('notifications')}
          value={isAllowed}
          onChange={(isOn) => void (isOn ? allow() : Linking.openSettings())}
        />
        {isAllowed && (
          <BusyRow
            name={t('reminders')}
            value={me.reminder_time}
            isLink
            onPress={query.data && (() => void pickTime())}
            {...waiting}
          />
        )}
      </Section>
    </>
  );
}
