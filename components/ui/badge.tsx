import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { createStyles } from '@/hooks/use-styles';

/** Something in a row that has to stand out, e.g. "za 4 dni" at a thing better bought later. */
export function Badge({ icon, children }: { icon: LucideIcon; children: string }) {
  const styles = useStyles();
  return (
    <View style={styles.badge}>
      <Icon of={icon} size={14} color="success" strokeWidth={2.8} />
      <Text variant="label" color="success" style={styles.text}>
        {children}
      </Text>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingVertical: 1,
    paddingLeft: 6,
    paddingRight: 9,
    borderRadius: 10,
    backgroundColor: colors.successFill,
  },
  text: { flexShrink: 1 },
}));
