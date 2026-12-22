import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useStockActions } from '@/components/home/use-stock-actions';
import { useStockWords } from '@/components/home/use-stock-words';
import { Button } from '@/components/native/button';
import { Row } from '@/components/native/row';
import { INSET, Section } from '@/components/native/section';
import { useConfirmStock, type HomeItemDTO } from '@/data/home';
import type { ProductDTO } from '@/data/products';
import { createStyles } from '@/hooks/use-styles';

/** The top of the product's screen: how much of it is at home, "Mamy" and "Nie ma". */
export function Stock({ product, item }: { product: ProductDTO; item: HomeItemDTO | undefined }) {
  const { t } = useTranslation('home');
  const styles = useStyles();
  const { amount } = useStockWords();
  const confirm = useConfirmStock();
  const fresh = useStockActions(product, item, 'fresh');
  const frozen = useStockActions(product, item, 'frozen');
  const isFresh = !!item && item.fresh !== 0;
  const isFrozen = !!item && item.frozen !== 0;
  const isHome = isFresh || isFrozen;
  return (
    <>
      <Section>
        {(isFresh || !isFrozen) && (
          <Row name={t('amount')} value={isFresh ? amount(item, 'fresh') : undefined} isLink onPress={fresh.correct} />
        )}
        {isFrozen && (
          <Row name={t('frozen')} value={amount(item, 'frozen')} isLink actions={frozen.menu} onPress={frozen.correct} />
        )}
      </Section>
      <View style={styles.answers}>
        <Button
          title={t('have')}
          symbol={isHome ? 'check' : undefined}
          variant={isHome ? 'chosen' : 'quiet'}
          onPress={() => void confirm(product.id)}
          style={styles.answer}
        />
        <Button
          title={t('not_have')}
          symbol={isHome ? undefined : 'check'}
          variant={isHome ? 'quiet' : 'chosen'}
          onPress={() => {
            if (isFresh || !isFrozen) fresh.remove();
            if (isFrozen) frozen.remove();
          }}
          style={styles.answer}
        />
      </View>
    </>
  );
}

const useStyles = createStyles(() => ({
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 12, paddingHorizontal: INSET },
  answer: { flexGrow: 1, flexBasis: 130 },
}));
