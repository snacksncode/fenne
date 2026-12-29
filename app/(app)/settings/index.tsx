import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { Bell, Clock, House, Languages, ListOrdered, Moon, Smartphone, Sun, UserPlus, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';
import { MovingView } from '@/components/native/moving-view';
import { PersonRow, useInvite, usePeople } from '@/components/account/people';
import { useWaitingRow } from '@/components/account/waiting';
import { Text } from '@/components/native/text';
import { Dropdown } from '@/components/ui/dropdown';
import { GroupTitle } from '@/components/ui/group-title';
import { Page } from '@/components/ui/page';
import { Card, Row, SwitchRow } from '@/components/ui/rows';
import { TimeRow } from '@/components/ui/time-row';
import { GROUP_SPACE } from '@/constants/design';
import { appear, moving, vanish } from '@/constants/motion';
import { type Language, type MeDTO, useFamily, useMe, useUpdateMe } from '@/data/account';
import { useAttempt } from '@/hooks/use-attempt';
import { useAllowNotifications, useNotificationPermission } from '@/hooks/use-notifications';
import { useColors } from '@/hooks/use-styles';
import { chooseAppearance, savedAppearance } from '@/lib/appearance';
import { go } from '@/lib/navigation';

const LOOKS = [{ value: 'auto', Icon: Smartphone }, { value: 'light', Icon: Sun }, { value: 'dark', Icon: Moon }] as const;
const LANGUAGES: { value: Language; name: string }[] = [{ value: 'pl', name: 'Polski' }, { value: 'en', name: 'English' }];

/** Helps when somebody reports a problem. The update has no number, only an id. */
const update = Updates.updateId?.slice(0, 7);
const version = [Constants.expoConfig?.version, update && `(${update})`].filter(Boolean).join(' ');

export default function SettingsScreen() {
  const { t, i18n } = useTranslation(['account', 'common']);
  const c = useColors();
  const [appearance, setAppearance] = useState(savedAppearance);

  const people = usePeople();
  const invite = useInvite();
  const waitingHome = useWaitingRow(useFamily());
  const query = useMe();
  const waitingMe = useWaitingRow(query);
  const updateMe = useUpdateMe();
  const attempt = useAttempt();
  const me: Partial<MeDTO> = { ...query.data, ...(updateMe.isPending && updateMe.variables) };
  // The app already speaks it, also when the account could not be loaded.
  const language = me.language ?? (i18n.language as Language);
  const isAllowed = !!useNotificationPermission().data?.granted;
  const allow = useAllowNotifications();
  const save = (details: Partial<Pick<MeDTO, 'language' | 'reminder_time'>>, what: string) => void attempt(() => updateMe.mutateAsync(details), what);

  const changeLook = (next: typeof appearance) => {
    chooseAppearance(next);
    setAppearance(next);
  };

  return (
    <Page
      title={t('settings')}
      contentStyle={{ gap: GROUP_SPACE }}
    >
      <View>
        <GroupTitle kind="home">{t('household')}</GroupTitle>
        <Card>
          {people?.map((person) => <PersonRow key={person.id} {...person} />)}
          <Row name={t('invite')} Icon={UserPlus} iconColor={c.accentIcon} onPress={invite && (() => void invite())} {...waitingHome} />
          <Row name={t('manage_household')} Icon={House} iconColor={c.accentIcon} leads="next" onPress={go.household} />
        </Card>
      </View>
      <Card>
        <Row name={t('account')} value={me.name} Icon={UserRound} iconColor={c.accentIcon} leads="next" onPress={go.account} />
        <Row name={t('aisle_order')} Icon={ListOrdered} iconColor={c.accentIcon} leads="next" onPress={go.aisles} />
      </Card>
      <Card>
        <Dropdown options={LOOKS.map(({ value, Icon }) => ({ name: t(`appearances.${value}`), Icon, color: c.lookIcon, isChosen: value === appearance, onPress: () => changeLook(value) }))}>
          {(open, isOpen) => <Row isOpen={isOpen} name={t('appearance')} value={t(`appearances.${appearance}`)} Icon={Moon} iconColor={c.lookIcon} leads="open" onPress={open} />}
        </Dropdown>
        <Dropdown options={LANGUAGES.map(({ value, name }) => ({ name, isChosen: value === language, onPress: () => save({ language: value }, t('language_not_saved')) }))}>
          {(open, isOpen) => <Row isOpen={isOpen} name={t('language')} value={LANGUAGES.find(({ value }) => value === language)?.name} Icon={Languages} iconColor={c.lookIcon} leads="open" onPress={open} />}
        </Dropdown>
      </Card>
      <Card>
        {/* Only the phone's settings can take the permission back. */}
        <SwitchRow name={t('notifications')} Icon={Bell} iconColor={c.reminderIcon} isOn={isAllowed} onChange={(isOn) => void (isOn ? allow() : Linking.openSettings())} />
        {isAllowed && (
          <MovingView entering={appear} exiting={vanish}>
            <TimeRow name={t('reminder_time')} time={me.reminder_time} Icon={Clock} iconColor={c.reminderIcon} onChange={(next) => save({ reminder_time: next }, t('time_not_saved'))} {...waitingMe} />
          </MovingView>
        )}
      </Card>
      <MovingView layout={moving}>
        <Text variant="footnote" color="onSurfaceMuted" style={{ textAlign: 'center' }}>{`${t('version')} ${version}`}</Text>
      </MovingView>
    </Page>
  );
}
