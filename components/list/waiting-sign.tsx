import { CloudOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { TopButton } from '@/components/ui/bars';
import { useDelayed } from '@/hooks/use-delayed';
import { useWaitingChanges } from '@/lib/changes';
import { haptics } from '@/lib/haptics';
import { showMessage } from '@/lib/message';

/** With a connection, also a slow one, it takes a moment, and nobody has to know about it. */
const PATIENCE = 3000;
const useIsWaiting = () => useDelayed(useWaitingChanges().some(({ name }) => name.startsWith('list.')), PATIENCE);

/** In a shop without a connection: something ticked or written down is so far only on this phone. Stands before the profile, whose place and that of the small title stay the same. */
export function WaitingSign() {
  const { t } = useTranslation('list');
  if (!useIsWaiting()) return null;
  const tell = () => {
    haptics.tap();
    showMessage({ text: t('waiting_long') });
  };
  return (
    <View style={s.place}>
      <TopButton label={t('waiting')} Icon={CloudOff} onPress={tell} />
    </View>
  );
}

const s = StyleSheet.create({ place: { position: 'absolute', right: 44 + 12, top: 0 } });
