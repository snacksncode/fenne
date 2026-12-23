import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { BoughtOn } from '@/components/home/bought-on';
import { isTooMuch, MOST, stepOf, wholeAmount } from '@/components/home/amounts';
import { useStockActions } from '@/components/home/use-stock-actions';
import { useStockWords } from '@/components/home/use-stock-words';
import { AmountDial } from '@/components/native/amount-dial';
import { Button } from '@/components/native/button';
import { Row } from '@/components/native/row';
import { INSET, Section } from '@/components/native/section';
import { isOnlyFrozen as isInFreezer, useConfirmStock, useSetStock, type HomeItemDTO } from '@/data/home';
import type { ProductDTO } from '@/data/products';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';

/** The top of the product's screen: how much of it is at home, "Mamy" and "Nie ma". */
export function Stock({ product, item }: { product: ProductDTO; item: HomeItemDTO | undefined }) {
  const { t } = useTranslation(['home', 'list']);
  const styles = useStyles();
  const isLargeText = useLargeText();
  const { amount, most } = useStockWords();
  const setStock = useSetStock();
  const confirm = useConfirmStock();
  const fresh = useStockActions(product, item, 'fresh');
  const frozen = useStockActions(product, item, 'frozen');
  const { id, unit } = product;
  const isFresh = !!item && item.fresh !== 0;
  const isFrozen = !!item && item.frozen !== 0;
  const isHome = isFresh || isFrozen;
  /** The large number is about the freezer when there is nothing else. */
  const isOnlyFrozen = isInFreezer(item);
  const shown = item ? wholeAmount(isOnlyFrozen ? item.frozen : item.fresh, unit) : 0;
  const since = item?.since ?? undefined;
  const isHuge = shown !== null && isTooMuch({ amount: shown, unit });
  const inFreezer = isOnlyFrozen ? t('in_freezer') : undefined;
  /** How many times too much was given. Each makes the number go back to what is saved. */
  const [refused, setRefused] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const change = (next: number) => {
    if (isTooMuch({ amount: next, unit })) {
      setRefused(refused + 1);
      return setError(t('at_most', { amount: most(unit) }));
    }
    setError(null);
    setStock(id, { amount: next, unit, ...(isOnlyFrozen ? { frozen: true } : { since }) });
  };
  const unitName = unit === 'szt.' ? t('list:pieces') : unit;
  return (
    <>
      <AmountDial
        key={refused}
        isPatient
        label={isOnlyFrozen ? t('frozen') : t('amount')}
        value={isHuge ? MOST[unit] : shown}
        unit={unitName}
        detail={isHuge ? [t('over', { amount: most(unit) }), inFreezer].filter(Boolean).join(' ') : inFreezer}
        error={error}
        step={stepOf(product)}
        onChange={change}
      />
      <View style={styles.answers}>
        <Button
          title={t('have')}
          symbol={isHome ? 'check' : undefined}
          variant={isHome ? 'chosen' : 'quiet'}
          onPress={() => confirm(id)}
          style={[styles.answer, isLargeText && styles.wide]}
        />
        <Button
          title={t('not_have')}
          symbol={isHome ? undefined : 'check'}
          variant={isHome ? 'quiet' : 'chosen'}
          onPress={() => {
            if (isFresh || !isFrozen) fresh.remove();
            if (isFrozen) frozen.remove();
          }}
          style={[styles.answer, isLargeText && styles.wide]}
        />
      </View>
      <Section>
        {isFrozen && !isOnlyFrozen && (
          <Row name={t('frozen')} value={amount(item, 'frozen')} isLink actions={frozen.menu} onPress={frozen.correct} />
        )}
        {isFresh && (
          <BoughtOn
            since={since}
            onChange={(day) => (shown === null ? confirm(id, day) : setStock(id, { amount: shown, unit, since: day }))}
          />
        )}
      </Section>
    </>
  );
}

const useStyles = createStyles(() => ({
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 12, paddingHorizontal: INSET },
  answer: { flexGrow: 1, flexBasis: 130 },
  wide: { flexBasis: '100%' },
}));
