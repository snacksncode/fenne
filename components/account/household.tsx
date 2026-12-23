import { useTranslation } from 'react-i18next';
import { Share, View } from 'react-native';
import { sortBy } from 'remeda';
import { BusyRow, hasFailed } from '@/components/account/busy-row';
import { confirm } from '@/components/account/confirm';
import { Button } from '@/components/native/button';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { SkeletonRows } from '@/components/native/skeleton';
import { Pending } from '@/components/native/states';
import { Blank } from '@/components/products/blank';
import { useAttempt } from '@/components/products/use-changes';
import {
  deviceTimezone,
  useFamily,
  useJoinFamily,
  useLeaveFamily,
  useMe,
  useNewJoinCode,
  useUpdateFamily,
  type HouseholdDTO,
  type MeDTO,
} from '@/data/account';
import { formatTimezone } from '@/date-tools';
import { useDelayed } from '@/hooks/use-delayed';
import { ApiError } from '@/lib/errors';
import { showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

/** In two parts, so that it is easy to read aloud. The server ignores the dash. */
export const formatJoinCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

/** "Cofnij" goes back with the code of the household that was left. */
export function useSayMoved() {
  const { mutateAsync: join } = useJoinFamily();
  return (text: string, oldCode: string) =>
    showMessage({ text, undo: () => join(oldCode), path: '/settings/household', stays: true });
}

type Props = { household: HouseholdDTO; me?: MeDTO };

/** The main thing to do here, for the bottom of the screen. */
export function InviteButton({ household, me }: Partial<Props>) {
  const { t } = useTranslation('account');
  const { present } = useSheets();
  const invite = async () => {
    if (!household) return;
    // Until now nobody else could see the name.
    if (me?.name === t('default_name')) await present('name');
    await Share.share({ message: t('invitation', { code: formatJoinCode(household.join_code) }) });
  };
  return (
    <Button
      variant="main"
      title={t('invite')}
      isDisabled={!household}
      style={{ flex: 1 }}
      onPress={() => void invite()}
    />
  );
}

/** Everything here comes from one request, apart from which person is "Ty". */
export function HouseholdSettings() {
  const { t } = useTranslation('account');
  const household = useFamily();
  const me = useMe();
  const isLate = useDelayed(!household.data);
  if (household.data && !isLate) return <Loaded household={household.data} me={me.data} />;
  if (hasFailed(household)) return <Pending query={household} what={t('household_not_loaded')} />;
  return (
    <>
      <Section title={t('people')}>
        {/* Keeps its place from the beginning, so that nothing under it moves. */}
        <View style={!isLate && { opacity: 0 }}>
          <SkeletonRows count={2} />
        </View>
      </Section>
      <Section>
        <Row name={t('household_code')} trailing={isLate && <Blank width={76} />} />
        <Row name={t('new_code')} isLink />
      </Section>
      <Section>
        <Row name={t('other_household')} isLink />
      </Section>
    </>
  );
}

function Loaded({ household, me }: Props) {
  const { t, i18n } = useTranslation('account');
  const { present } = useSheets();
  const newCode = useNewJoinCode();
  const leave = useLeaveFamily();
  const update = useUpdateFamily();
  const sayMoved = useSayMoved();
  const attempt = useAttempt();
  const { refetch } = useFamily();

  const code = formatJoinCode(household.join_code);
  const members = sortBy(household.members, ({ id }) => id !== me?.id);
  const isElsewhere = !!household.timezone && household.timezone !== deviceTimezone();

  const askForNewCode = () =>
    confirm(t, {
      title: t('new_code_question'),
      text: t('new_code_long'),
      action: t('new_code'),
      onConfirm: () => void attempt(() => newCode.mutateAsync(), t('code_not_changed')),
    });
  // The move remounts the whole app, and callbacks given to `mutate` do not outlive this screen.
  const leaveNow = () =>
    attempt(async () => {
      try {
        await leave.mutateAsync();
      } catch (error) {
        // Only the answer may have been lost. Then the new household comes from here.
        if (!(error instanceof ApiError)) void refetch();
        throw error;
      }
      sayMoved(t('left'), household.join_code);
    }, t('not_left'));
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
          <Row key={id} name={name} value={id === me?.id ? t('you') : undefined} />
        ))}
      </Section>
      <Section>
        <Row name={t('household_code')} value={code} />
        <BusyRow name={t('new_code')} isLink isBusy={newCode.isPending} onPress={askForNewCode} />
      </Section>
      {isElsewhere && (
        <Section>
          <Row name={t('timezone')} value={formatTimezone(household.timezone!, i18n.language)} />
          <BusyRow
            name={t('use_phone_timezone')}
            isBusy={update.isPending}
            onPress={() => void attempt(() => update.mutateAsync({ timezone: deviceTimezone() }), t('timezone_not_saved'))}
          />
        </Section>
      )}
      <Section>
        <Row
          name={t('other_household')}
          isLink
          onPress={leave.isPending ? undefined : () => void present('join-household')}
        />
      </Section>
      <Section>
        {members.length > 1 && (
          <BusyRow name={t('leave')} tone="destructive" isBusy={leave.isPending} onPress={askToLeave} />
        )}
      </Section>
    </>
  );
}
