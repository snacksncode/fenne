import { Check, Plus } from 'lucide-react-native';
import { View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { createStyles } from '@/hooks/use-styles';

/** At the end of a row that can be added: a plus, then a check. */
export function PickMark({ isPicked }: { isPicked?: boolean }) {
  const styles = useStyles();
  return (
    <View style={[styles.mark, isPicked && styles.picked]}>
      <Icon of={isPicked ? Check : Plus} size={18} strokeWidth={3} color={isPicked ? 'onText' : 'text'} />
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  mark: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2.2,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  picked: { backgroundColor: colors.text, borderColor: colors.text },
}));
