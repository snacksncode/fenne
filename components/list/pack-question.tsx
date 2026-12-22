import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useAmounts } from '@/components/products/amounts';
import { Button } from '@/components/ui/button';
import { Glass } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { useAnswerPackSize, useStopAskingForPack, type ListItemDTO } from '@/data/list';
import { createStyles } from '@/hooks/use-styles';
import { useSheets } from '@/lib/sheet-context';

const SIZES = [200, 250, 400, 500];

/** Asked once something has been bought whose pack nobody knows. The next tick takes its place. */
export function PackQuestion({ row }: { row: ListItemDTO }) {
  const { t } = useTranslation(['common', 'list']);
  const styles = useStyles();
  const { format } = useAmounts();
  const { present } = useSheets();
  const answer = useAnswerPackSize();
  const stopAsking = useStopAskingForPack();
  const { unit } = row.product;

  const askForOther = async () => {
    const other = await present('list-amount', {
      data: { title: t('list:pack_size'), units: unit === 'ml' ? ['ml', 'l'] : ['g', 'kg'] },
    });
    if (other) answer(row.id, other.unit === unit ? other.amount : other.amount * 1000);
  };

  return (
    <Glass style={styles.card}>
      <Text variant="heading" accessibilityLiveRegion="polite">
        {t('list:pack_question', { name: row.label ?? row.product.name })}
      </Text>
      <View style={styles.answers}>
        {SIZES.map((size) => (
          <Button key={size} variant="secondary" title={format(size, unit)} onPress={() => answer(row.id, size)} style={styles.answer} />
        ))}
        <Button variant="secondary" title={t('list:other')} onPress={() => void askForOther()} style={styles.answer} />
        <Button variant="secondary" title={t('list:do_not_ask')} onPress={() => stopAsking(row.id)} style={styles.answer} />
      </View>
    </Glass>
  );
}

const useStyles = createStyles(() => ({
  card: { gap: 10, padding: 14, paddingLeft: 18, borderRadius: 26, borderCurve: 'continuous' },
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  answer: { paddingHorizontal: 14 },
}));
