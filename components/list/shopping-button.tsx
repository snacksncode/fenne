import { useRouter } from 'expo-router';
import { Utensils } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Glass } from '@/components/ui/glass';
import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import { Touchable } from '@/components/ui/touchable';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';

/** In the header of the List, also when something is already on it. */
export function ShoppingButton() {
  const { t } = useTranslation('list');
  const styles = useStyles();
  const router = useRouter();
  const isLargeText = useLargeText();
  const open = () => router.push('/shopping');
  if (isLargeText) return <IconButton icon={Utensils} label={t('shopping')} onPress={open} />;
  return (
    <Touchable onPress={open}>
      <Glass isInteractive style={styles.button}>
        <Text variant="strong">{t('shopping')}</Text>
      </Glass>
    </Touchable>
  );
}

const useStyles = createStyles(() => ({
  button: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 24, borderCurve: 'continuous' },
}));
