import { bottleSpray, bottleToothbrushComb, pepperChilli } from '@lucide/lab';
import {
  Apple,
  Bone,
  BottleWine,
  CakeSlice,
  Cookie,
  createLucideIcon,
  Croissant,
  CupSoda,
  Egg,
  Fish,
  Ghost,
  Ham,
  Snowflake,
  Wheat,
  type LucideIcon,
} from 'lucide-react-native';
import { View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { GUTTER } from '@/constants/layout';
import { createStyles } from '@/hooks/use-styles';

/** By the ids of the catalogue. */
const icons: Record<string, LucideIcon> = {
  'warzywa-i-owoce': Apple,
  pieczywo: Croissant,
  'nabial-i-jajka': Egg,
  mieso: Ham,
  ryby: Fish,
  mrozonki: Snowflake,
  'suche-i-puszki': Wheat,
  sosy: BottleWine,
  przyprawy: createLucideIcon('pepper-chilli', pepperChilli),
  'do-pieczenia': CakeSlice,
  przekaski: Cookie,
  napoje: CupSoda,
  chemia: createLucideIcon('bottle-spray', bottleSpray),
  higiena: createLucideIcon('bottle-toothbrush-comb', bottleToothbrushComb),
  'dla-zwierzat': Bone,
};

export const aisleIcon = (aisle: string) => icons[aisle] ?? Ghost;

/** Above the rows of one aisle. Names and their order come from `useAisles`. */
export function AisleHeader({ aisle, name }: { aisle: string; name: string }) {
  const styles = useStyles();
  return (
    <View accessibilityRole="header" accessible style={styles.header}>
      <Icon of={aisleIcon(aisle)} size={20} color="textMuted" />
      <Text variant="label" color="textMuted" style={styles.name}>
        {name}
      </Text>
    </View>
  );
}

const useStyles = createStyles(() => ({
  header: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingTop: 20, paddingBottom: 2, paddingHorizontal: GUTTER },
  name: { flexShrink: 1 },
}));
