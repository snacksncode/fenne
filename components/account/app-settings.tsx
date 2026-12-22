import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { SwitchRow } from '@/components/native/switch-row';
import { useUpdateMe, type Language, type MeDTO } from '@/data/account';
import { useAllowNotifications, useNotificationPermission } from '@/hooks/use-notifications';
import { chooseAppearance, savedAppearance, type AppearanceChoice } from '@/lib/appearance';
import { showError } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

const APPEARANCES: AppearanceChoice[] = ['auto', 'light', 'dark'];
const LANGUAGES: Record<Language, string> = { pl: 'Polski', en: 'English' };
/** From 06:00 to 23:00. */
const HOURS = Array.from({ length: 18 }, (_, index) => `${index + 6}:00`.padStart(5, '0'));

export function AppSettings({ me: saved }: { me: MeDTO }) {
  const { t } = useTranslation('account');
  const { present } = useSheets();
  const [appearance, setAppearance] = useState(savedAppearance);
  const update = useUpdateMe();
  const isAllowed = !!useNotificationPermission().data?.granted;
  const allow = useAllowNotifications();
  const me = update.isPending ? { ...saved, ...update.variables } : saved;

  /** Returns nothing when the sheet was closed without choosing. */
  const choose = async <Value extends string>(title: string, value: Value, options: { value: Value; label: string }[]) =>
    (await present('choice', { data: { title, value, options } })) as Value | undefined;
  const save = (details: Partial<Pick<MeDTO, 'language' | 'reminder_time'>>) =>
    update.mutate(details, { onError: (error) => showError(error, t) });

  const pickAppearance = async () => {
    const options = APPEARANCES.map((value) => ({ value, label: t(`appearances.${value}`) }));
    const chosen = await choose(t('appearance'), appearance, options);
    if (!chosen) return;
    chooseAppearance(chosen);
    setAppearance(chosen);
  };
  const pickLanguage = async () => {
    const options = (['pl', 'en'] as const).map((value) => ({ value, label: LANGUAGES[value] }));
    const language = await choose(t('language'), me.language, options);
    if (language) save({ language });
  };
  const pickTime = async () => {
    const options = HOURS.map((value) => ({ value, label: value }));
    const time = await choose(t('reminder_time'), me.reminder_time, options);
    if (time) save({ reminder_time: time });
  };

  return (
    <>
      <Section>
        <Row name={t('appearance')} value={t(`appearances.${appearance}`)} isLink onPress={() => void pickAppearance()} />
        <Row name={t('language')} value={LANGUAGES[me.language]} isLink onPress={() => void pickLanguage()} />
      </Section>
      <Section>
        {/* Only the phone's settings can take the permission back. */}
        <SwitchRow
          name={t('notifications')}
          value={isAllowed}
          onChange={(isOn) => void (isOn ? allow() : Linking.openSettings())}
        />
        {isAllowed && <Row name={t('reminders')} value={me.reminder_time} isLink onPress={() => void pickTime()} />}
      </Section>
    </>
  );
}
