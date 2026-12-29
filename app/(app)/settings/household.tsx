import { ArrowRightLeft, Clock, LogOut, UserPlus } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions } from 'react-native';
import { formatJoinCode } from '@/components/account/codes';
import { confirm } from '@/components/account/confirm';
import { useInvite } from '@/components/account/people';
import { Members } from '@/components/account/members';
import { Ticket } from '@/components/account/ticket';
import { useSayMoved } from '@/components/account/use-say-moved';
import { Pending } from '@/components/native/states';
import { Dropdown } from '@/components/ui/dropdown';
import { Footer } from '@/components/ui/footer';
import { BigButton } from '@/components/ui/options';
import { Page } from '@/components/ui/page';
import { Card, Row } from '@/components/ui/rows';
import { GROUP_SPACE, MARGIN } from '@/constants/design';
import { deviceTimezone, type HouseholdDTO, useFamily, useLeaveFamily, useMe, useNewJoinCode, useUpdateFamily } from '@/data/account';
import { formatTimezone } from '@/date-tools';
import { useAttempt } from '@/hooks/use-attempt';
import { useColors } from '@/hooks/use-styles';
import { ApiError } from '@/lib/errors';
import { openSheet } from '@/lib/sheets';

export default function HouseholdScreen() {
  const { t, i18n } = useTranslation('account');
  const household = useFamily();
  const invite = useInvite();
  const update = useUpdateFamily();
  const attempt = useAttempt();

  // The clock of the household decides which day is today, so it matters only when this phone has another one.
  const zones = [household.data?.timezone, deviceTimezone()].flatMap((value) => (value ? [{ value, name: formatTimezone(value, i18n.language) }] : []));
  const isElsewhere = zones.length > 1 && zones[0]!.name !== zones[1]!.name;
  const chooseZone = (timezone: string) => {
    if (timezone !== household.data?.timezone) void attempt(() => update.mutateAsync({ timezone }), t('timezone_not_saved'));
  };

  return (
    <Page
      title={t('household')}
      hasDock
      contentStyle={{ gap: GROUP_SPACE }}
      floating={<Footer><BigButton text={t('invite')} Icon={UserPlus} isOff={!invite} onPress={invite && (() => void invite())} style={{ flex: 1 }} /></Footer>}
    >
      {household.data ? (
        <Loaded household={household.data} refetch={household.refetch}>
          {isElsewhere && (
            <Dropdown options={zones.map(({ value, name }, index) => ({ name, isChosen: index === 0, onPress: () => chooseZone(value) }))}>
              {(open, isOpen) => <Row isOpen={isOpen} name={t('timezone')} value={zones[0]!.name} Icon={Clock} leads="open" isBusy={update.isPending} onPress={open} />}
            </Dropdown>
          )}
        </Loaded>
      ) : (
        <Pending query={household} what={t('household_not_loaded')} />
      )}
    </Page>
  );
}

function Loaded({ household, refetch, children }: { household: HouseholdDTO; refetch: () => unknown; children: ReactNode }) {
  const { t } = useTranslation('account');
  const c = useColors();
  const width = useWindowDimensions().width - 2 * MARGIN;
  const { data: me } = useMe();
  const newCode = useNewJoinCode();
  const leave = useLeaveFamily();
  const sayMoved = useSayMoved();
  const attempt = useAttempt();

  const askForNewCode = () =>
    confirm(t, {
      title: t('new_code_question'),
      text: t('new_code_long'),
      action: t('new_code'),
      isSafe: true,
      onConfirm: () => void attempt(() => newCode.mutateAsync(), t('code_not_changed')),
    });
  // Nothing moves along, and without anybody left there only the code leads back.
  const askToMove = () =>
    confirm(t, {
      title: t('other_household_question'),
      // With a dash that does not break a line.
      text: t('way_back', { code: formatJoinCode(household.join_code).replace('-', '‑') }),
      action: t('next'),
      isSafe: true,
      onConfirm: () => void openSheet('join-household'),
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
  const others = household.members.filter(({ id }) => id !== me?.id);
  const heir = me?.id === household.host_id ? others[0] : undefined;
  const askToLeave = () =>
    confirm(t, { title: t('leave_question'), text: [t('leave_long'), heir && t('leave_to', { name: heir.name })].filter(Boolean).join(' '), action: t('leave'), onConfirm: () => void leaveNow() });

  return (
    <>
      <Members household={household} />
      <Ticket width={width} joinCode={household.join_code} isChanging={newCode.isPending} onChange={askForNewCode} />
      <Card>
        {children}
        <Row name={t('other_household')} Icon={ArrowRightLeft} leads="next" onPress={leave.isPending ? undefined : askToMove} />
        {/* The last person has nobody to leave it to. */}
        {household.members.length > 1 && (
          <Row name={t('leave')} Icon={LogOut} iconColor={c.danger} textColor={c.danger} isBusy={leave.isPending} onPress={askToLeave} />
        )}
      </Card>
    </>
  );
}
