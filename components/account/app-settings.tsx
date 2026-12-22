import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { ReminderTime } from '@/components/account/reminder-time';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Segmented } from '@/components/ui/segmented';
import { SettingRow } from '@/components/ui/setting-row';
import { Text } from '@/components/ui/text';
import { useUpdateMe, type Language, type MeDTO } from '@/data/account';
import { useAllowNotifications, useNotificationPermission } from '@/hooks/use-notifications';
import { chooseAppearance, savedAppearance, type AppearanceChoice } from '@/lib/appearance';
import { showError } from '@/lib/message';

const appearances: AppearanceChoice[] = ['auto', 'light', 'dark'];
const languages: { value: Language; label: string }[] = [
  { value: 'pl', label: 'Polski' },
  { value: 'en', label: 'English' },
];

export function AppSettings({ me }: { me: MeDTO }) {
  const { t } = useTranslation(['account', 'common']);
  const router = useRouter();
  const [appearance, setAppearance] = useState(savedAppearance);
  const update = useUpdateMe();
  const permission = useNotificationPermission();
  const allow = useAllowNotifications();
  return (
    <View>
      <SettingRow label={t('appearance')}>
        <Segmented
          options={appearances.map((value) => ({ value, label: t(`appearances.${value}`) }))}
          value={appearance}
          onChange={(choice) => {
            chooseAppearance(choice);
            setAppearance(choice);
          }}
        />
      </SettingRow>
      <SettingRow label={t('language')}>
        <Segmented
          options={languages}
          value={(update.isPending && update.variables.language) || me.language}
          onChange={(language) =>
            update.mutate({ language }, { onError: (error) => showError(error, t) })
          }
        />
      </SettingRow>
      <SettingRow label={t('notifications')} explanation={t('notifications_long')}>
        {permission.data?.granted ? (
          <Text color="textMuted">{t('notifications_on')}</Text>
        ) : (
          <Button variant="secondary" title={t('turn_on')} onPress={() => void allow()} />
        )}
      </SettingRow>
      {permission.data?.granted && <ReminderTime me={me} />}
      <ListRow
        isInSheet
        name={t('common:how_it_works')}
        trailing={<Icon of={ChevronRight} size={20} color="outline" />}
        onPress={() => router.push('/how-it-works')}
      />
    </View>
  );
}
