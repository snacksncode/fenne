import { useTranslation } from 'react-i18next';
import { Glass } from '@/components/native/glass';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { useDelayed } from '@/hooks/use-delayed';
import { createStyles } from '@/hooks/use-styles';
import { useWaitingChanges } from '@/lib/changes';
import { haptics } from '@/lib/haptics';
import { showMessage } from '@/lib/message';

/** With a connection it takes a moment, and nobody has to know about it. */
export const useIsWaiting = () => useDelayed(useWaitingChanges().some(({ name }) => name.startsWith('list.')));

/** In a shop without a connection: something ticked or written down is so far only on this phone. */
export function WaitingSign() {
  const { t } = useTranslation('list');
  const styles = useStyles();
  return (
    <Touch
      accessibilityLabel={t('waiting')}
      onPress={() => {
        haptics.tap();
        showMessage({ text: t('waiting_long') });
      }}
      containerStyle={styles.place}
    >
      <Glass style={styles.sign}>
        <SystemIcon of="time" size={16} color="labelMuted" />
        <Text variant="footnote" color="labelMuted" accessibilityLiveRegion="polite">
          {t('waiting')}
        </Text>
      </Glass>
    </Touch>
  );
}

export const WAITING_HEIGHT = 44;
const useStyles = createStyles(() => ({
  place: { alignSelf: 'center', minHeight: WAITING_HEIGHT, justifyContent: 'center' },
  sign: { minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 17, borderCurve: 'continuous' },
}));
