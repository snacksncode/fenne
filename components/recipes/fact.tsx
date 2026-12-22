import { CookingPot, Zap, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import type { Effort } from '@/data/recipes';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  icon: LucideIcon;
  /** For the screen reader, when a number alone does not say enough. */
  label?: string;
  children: string;
};

/** One thing to know about a recipe. Several stand next to each other, never joined into a sentence. */
export function Fact({ icon, label, children }: Props) {
  const styles = useStyles();
  return (
    <View accessible accessibilityLabel={label ?? children} style={styles.fact}>
      <Icon of={icon} size={16} color="textMuted" />
      <Text variant="label" color="textMuted">
        {children}
      </Text>
    </View>
  );
}

/** Only what differs from most recipes is worth saying. */
export function EffortFact({ effort }: { effort: Effort }) {
  const { t } = useTranslation('recipes');
  if (effort === 'normal') return null;
  return <Fact icon={effort === 'quick' ? Zap : CookingPot}>{t(`effort.${effort}`)}</Fact>;
}

const useStyles = createStyles(() => ({ fact: { flexDirection: 'row', alignItems: 'center', gap: 5 } }));
