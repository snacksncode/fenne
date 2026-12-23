import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoundButton } from '@/components/native/round-button';
import { Text } from '@/components/native/text';
import { MARGIN } from '@/constants/design';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  title: string;
  onClose: () => void;
  /** The check, for what is saved only with it. Disabled as long as there is nothing to save. */
  save?: { label: string; onPress?: () => void; isSaving?: boolean; isDisabled?: boolean };
  /** On a modal screen, which is a sheet as high as the phone. Its route shows no header of its own. */
  isModal?: boolean;
};

/** The top of everything that slides in from below. */
export function SheetHeader({ title, onClose, save, isModal }: Props) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.header, isModal && Platform.OS === 'android' && { paddingTop: top + 12 }]}>
      {isModal && Platform.OS === 'ios' && <View style={styles.grabber} />}
      <Text variant="title2" accessibilityRole="header" numberOfLines={2} style={styles.title}>
        {title}
      </Text>
      <RoundButton symbol="close" size={BUTTON} label={t('close')} onPress={onClose} />
      {save && (
        <RoundButton
          symbol="check"
          isMain
          size={BUTTON}
          label={save.label}
          isBusy={save.isSaving}
          isDisabled={save.isDisabled}
          onPress={() => save.onPress?.()}
        />
      )}
    </View>
  );
}

const BUTTON = 40;
const useStyles = createStyles((colors) => ({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 20, paddingHorizontal: MARGIN },
  grabber: {
    position: 'absolute',
    top: 6,
    left: '50%',
    marginLeft: -28,
    width: 56,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.labelFaint,
    opacity: 0.6,
  },
  title: { flex: 1 },
}));
