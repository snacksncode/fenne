import { useRouter } from 'expo-router';
import { ChevronRight, Send } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Share, View } from 'react-native';
import { sortBy } from 'remeda';
import { confirm } from '@/components/account/confirm';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { SettingRow } from '@/components/ui/setting-row';
import { Text } from '@/components/ui/text';
import { radius } from '@/constants/layout';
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
import { createStyles } from '@/hooks/use-styles';
import { showError, showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

/** In two parts, so that it is easy to read aloud. The server ignores the dash. */
export const formatJoinCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

/** "Cofnij" goes back with the code of the household that was left. */
export function useSayMoved() {
  const { mutateAsync: join } = useJoinFamily();
  return (text: string, oldCode: string) => showMessage({ text, undo: () => join(oldCode), path: '/settings' });
}

export function HouseholdSettings({ household, me }: { household: HouseholdDTO; me: MeDTO }) {
  const { t, i18n } = useTranslation('account');
  const styles = useStyles();
  const router = useRouter();
  const { present } = useSheets();
  const newCode = useNewJoinCode();
  const leave = useLeaveFamily();
  const update = useUpdateFamily();
  const sayMoved = useSayMoved();
  const sayWhy = (error: Error) => showError(error, t);

  const code = formatJoinCode(household.join_code);
  const members = sortBy(household.members, ({ id }) => id !== me.id);

  const share = async () => {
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

  const timezone = household.timezone ?? deviceTimezone();
  const isElsewhere = timezone !== deviceTimezone();
  const useThisTimezone = () =>
    update.mutate(
      { timezone: deviceTimezone() },
      {
        onSuccess: () => showMessage({ text: t('timezone_changed'), undo: () => update.mutateAsync({ timezone }) }),
        onError: sayWhy,
      }
    );

  return (
    <View>
      <View style={styles.code}>
        <Text variant="label" color="textMuted">
          {t('household_code')}
        </Text>
        <Text variant="display" selectable adjustsFontSizeToFit numberOfLines={1}>
          {code}
        </Text>
        <Text variant="detail" color="textMuted">
          {t('household_code_long')}
        </Text>
        <Button icon={Send} title={t('send_household_code')} onPress={() => void share()} style={styles.share} />
        <Button variant="link" title={t('new_code')} isLoading={newCode.isPending} onPress={askForNewCode} />
      </View>

      {members.map(({ id, name }) => (
        <SettingRow key={id} label={name}>
          {id === me.id && <Text color="textMuted">{t('you')}</Text>}
        </SettingRow>
      ))}
      <ListRow
        isInSheet
        name={t('aisle_order')}
        trailing={<Icon of={ChevronRight} size={20} color="outline" />}
        onPress={() => router.push('/aisles')}
      />
      <SettingRow label={t('timezone')} explanation={t('timezone_long')}>
        <Text color="textMuted">{formatTimezone(timezone, i18n.language)}</Text>
        {isElsewhere && (
          <Button variant="secondary" title={t('use_phone_timezone')} isLoading={update.isPending} onPress={useThisTimezone} />
        )}
      </SettingRow>
      <View style={styles.moves}>
        <Button variant="secondary" title={t('other_household')} onPress={() => void present('join-household')} />
        {members.length > 1 && (
          <Button variant="secondary" title={t('leave')} isLoading={leave.isPending} onPress={askToLeave} />
        )}
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  code: {
    gap: 4,
    marginBottom: 16,
    padding: 20,
    paddingBottom: 6,
    borderRadius: radius.card,
    borderCurve: 'continuous',
    backgroundColor: colors.fill,
  },
  share: { marginTop: 10 },
  moves: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 8 },
}));
