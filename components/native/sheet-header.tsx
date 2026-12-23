import { useIsFocused } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Platform, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoundButton } from '@/components/native/round-button';
import { MOST, Text } from '@/components/native/text';
import { MARGIN, type } from '@/constants/design';
import { createStyles, useColors } from '@/hooks/use-styles';
import { useSheetsIdle } from '@/lib/sheet-context';

type Props = {
  title: string;
  onClose: () => void;
  /** The title is a name that can be written over. */
  rename?: { label: string; placeholder: string; onChange: (text: string) => void };
  /** The check, for what is saved only with it. Disabled as long as there is nothing to save. */
  save?: { label: string; onPress?: () => void; isSaving?: boolean; isDisabled?: boolean };
  /** On a modal screen, which is a sheet as high as the phone. Its route shows no header of its own. */
  isModal?: boolean;
};

/** The top of everything that slides in from below. */
export function SheetHeader({ title, rename, onClose, save, isModal }: Props) {
  const { t } = useTranslation();
  const styles = useStyles();
  const colors = useColors();
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.header, isModal && Platform.OS === 'android' && { paddingTop: top + 12 }]}>
      {isModal && Platform.OS === 'ios' && <Grabber />}
      {rename ? (
        <TextInput
          accessibilityLabel={rename.label}
          placeholder={rename.placeholder}
          placeholderTextColor={colors.labelMuted}
          selectionColor={colors.primary}
          value={title}
          onChangeText={rename.onChange}
          returnKeyType="done"
          maxFontSizeMultiplier={MOST.title2}
          style={[styles.title, styles.input]}
        />
      ) : (
        <Text variant="title2" accessibilityRole="header" numberOfLines={2} style={styles.title}>
          {title}
        </Text>
      )}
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

/** Only on the sheet in front. */
function Grabber() {
  const styles = useStyles();
  const isFocused = useIsFocused();
  const isUncovered = useSheetsIdle();
  if (!isFocused || !isUncovered) return null;
  return (
    <View style={styles.top}>
      <View style={styles.grabber} />
    </View>
  );
}

const BUTTON = 40;
const { lineHeight: _, ...font } = type.title2;
const useStyles = createStyles((colors) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 20,
    paddingBottom: 8,
    paddingHorizontal: MARGIN,
    backgroundColor: colors.page,
    zIndex: 1,
  },
  top: { position: 'absolute', top: 6, left: 0, right: 0, alignItems: 'center' },
  grabber: {
    width: 56,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.labelFaint,
    opacity: 0.6,
  },
  title: { flex: 1 },
  input: { ...font, minHeight: 44, padding: 0, color: colors.label },
}));
