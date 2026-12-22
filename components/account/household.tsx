import { useTranslation } from 'react-i18next';
import { Share } from 'react-native';
import { sortBy } from 'remeda';
import { confirm } from '@/components/account/confirm';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import {
  deviceTimezone,
  useJoinFamily,
  useLeaveFamily,
  useNewJoinCode,
  useUpdateFamily,
  type HouseholdDTO,
  type MeDTO,
} from '@/data/account';
import { formatTimezone } from '@/date-tools';
import { showError, showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

/** In two parts, so that it is easy to read aloud. The server ignores the dash. */
export const formatJoinCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

/** "Cofnij" goes back with the code of the household that was left. */
export function useSayMoved() {
  const { mutateAsync: join } = useJoinFamily();
  return (text: string, oldCode: string) =>
    showMessage({ text, undo: () => join(oldCode), path: '/settings/household', stays: true });
}

export function HouseholdSettings({ household, me }: { household: HouseholdDTO; me: MeDTO }) {
  const { t, i18n } = useTranslation('account');
  const { present } = useSheets();
  const newCode = useNewJoinCode();
  const leave = useLeaveFamily();
  const update = useUpdateFamily();
  const sayMoved = useSayMoved();
  const sayWhy = (error: Error) => showError(error, t);

  const code = formatJoinCode(household.join_code);
  const members = sortBy(household.members, ({ id }) => id !== me.id);
  const isElsewhere = !!household.timezone && household.timezone !== deviceTimezone();

  const invite = async () => {
    // Until now nobody else could see the name.
    if (me.name === t('default_name')) await present('name');
    await Share.share({ message: t('invitation', { code }) });
  };
  const askForNewCode = () =>
    confirm(t, {
      title: t('new_code_question'),
      text: t('new_code_long'),
      action: t('new_code'),
      onConfirm: () => newCode.mutate(undefined, { onError: sayWhy }),
    });
  // The move remounts the whole app, and callbacks given to `mutate` do not outlive this screen.
  const leaveNow = () => leave.mutateAsync().then(() => sayMoved(t('left'), household.join_code), sayWhy);
  const askToLeave = () =>
    confirm(t, {
      title: t('leave_question'),
      text: t('leave_long'),
      action: t('leave'),
      onConfirm: () => void leaveNow(),
    });

  return (
    <>
      <Section title={t('people')}>
        {members.map(({ id, name }) => (
          <Row key={id} name={name} value={id === me.id ? t('you') : undefined} />
        ))}
        <Row name={t('invite')} tone="tint" onPress={() => void invite()} />
      </Section>
      <Section>
        <Row name={t('household_code')} value={code} />
        <Row name={t('new_code')} tone="tint" onPress={askForNewCode} />
      </Section>
      {isElsewhere && (
        <Section>
          <Row name={t('timezone')} value={formatTimezone(household.timezone!, i18n.language)} />
          <Row
            name={t('use_phone_timezone')}
            tone="tint"
            onPress={() => update.mutate({ timezone: deviceTimezone() }, { onError: sayWhy })}
          />
        </Section>
      )}
      <Section>
        <Row name={t('other_household')} tone="tint" onPress={() => void present('join-household')} />
        {members.length > 1 && <Row name={t('leave')} tone="destructive" onPress={askToLeave} />}
      </Section>
    </>
  );
}
