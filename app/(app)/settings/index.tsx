import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import * as Updates from 'expo-updates';
import { useTranslation } from 'react-i18next';
import { AppSettings } from '@/components/account/app-settings';
import { Page } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { GROUP_SPACE, MARGIN } from '@/constants/design';
import { useMe } from '@/data/account';

/** Helps when somebody reports a problem. The update has no number, only an id. */
const update = Updates.updateId?.slice(0, 7);
const version = [Constants.expoConfig?.version, update && `(${update})`].filter(Boolean).join(' ');

export default function SettingsScreen() {
  const { t } = useTranslation(['account', 'common']);
  const router = useRouter();
  const me = useMe();
  return (
    <Page hasLargeTitle title={t('settings')}>
      {me.data ? (
        <>
          <Section>
            <Row name={t('account')} value={me.data.name} isLink onPress={() => router.push('/settings/account')} />
            <Row name={t('household')} isLink onPress={() => router.push('/settings/household')} />
            <Row name={t('aisle_order')} isLink onPress={() => router.push('/aisles')} />
          </Section>
          <AppSettings me={me.data} />
          <Section>
            <Row name={t('common:how_it_works')} isLink onPress={() => router.push('/how-it-works')} />
          </Section>
          <Text variant="footnote" color="labelMuted" style={{ paddingTop: GROUP_SPACE, paddingHorizontal: MARGIN }}>
            {`${t('version')} ${version}`}
          </Text>
        </>
      ) : (
        <Pending query={me} />
      )}
    </Page>
  );
}
