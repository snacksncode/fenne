import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppSettings } from '@/components/account/app-settings';
import { HouseholdSettings } from '@/components/account/household';
import { LeaveAccount, PersonSettings } from '@/components/account/person';
import { Screen } from '@/components/ui/screen';
import { Pending } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { GUTTER } from '@/constants/layout';
import { useFamily, useMe } from '@/data/account';

/** Helps when somebody reports a problem. */
const release = ['Fenne', Constants.expoConfig?.version, Updates.updateId?.slice(0, 7), Updates.channel].filter(Boolean).join(' ');

export default function SettingsScreen() {
  const { t } = useTranslation(['account', 'common']);
  const me = useMe();
  const household = useFamily();
  return (
    <Screen leave="back" title={t('common:account')}>
      {me.data && household.data ? (
        <View style={{ paddingHorizontal: GUTTER, gap: 32 }}>
          <HouseholdSettings household={household.data} me={me.data} />
          <Section title={t('about_you')}>
            <PersonSettings me={me.data} />
          </Section>
          <Section title={t('this_app')}>
            <AppSettings me={me.data} />
          </Section>
          <LeaveAccount household={household.data} me={me.data} />
          <Text variant="small" color="textMuted" selectable style={{ textAlign: 'center' }}>
            {release}
          </Text>
        </View>
      ) : (
        <Pending query={me.data ? household : me} />
      )}
    </Screen>
  );
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={{ gap: 8 }}>
    <Text variant="section" accessibilityRole="header">
      {title}
    </Text>
    {children}
  </View>
);
