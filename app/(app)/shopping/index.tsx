import { useRouter } from 'expo-router';
import { ChevronDown, CookingPot } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { sortBy } from 'remeda';
import { CheckRow } from '@/components/shopping/check-row';
import { DayButton } from '@/components/shopping/day-button';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { Empty, Pending } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { Touchable } from '@/components/ui/touchable';
import { GUTTER } from '@/constants/layout';
import { useCatalog } from '@/data/products';
import { useShopping, type CheckItem } from '@/data/shopping';
import { useAisles } from '@/hooks/use-aisles';
import { createStyles } from '@/hooks/use-styles';

const keyOf = ({ product, frozen }: CheckItem) => `${product.id}-${frozen}`;

/** The first step: a look at what Fenne is not sure about. "Dalej" also skips it. */
export default function KitchenCheckScreen() {
  const { t } = useTranslation(['shopping', 'common']);
  const styles = useStyles();
  const router = useRouter();
  const catalog = useCatalog();
  const aisles = useAisles().map(({ id }) => id);
  const { until, check, buy, query, count } = useShopping();
  const [isHaveOpen, setIsHaveOpen] = useState(false);

  const isReady = check && aisles.length > 0;
  const byAisle = (items: CheckItem[]) => sortBy(items, ({ product }) => aisles.indexOf(product.aisle));
  const isNothingPlanned = isReady && !until && !buy?.length;
  const next = () => {
    void count();
    router.push('/shopping/buy');
  };

  return (
    <Screen
      leave="close"
      title={t('check')}
      titleStyle="plain"
      right={until && <DayButton until={until} />}
      dock={!isNothingPlanned && <Button title={t('next')} onPress={next} />}
    >
      {!isReady && <Pending query={check ? catalog : query} />}
      {isNothingPlanned && (
        <Empty icon={CookingPot} text={t('nothing_planned')} action={{ label: t('common:tabs.menu'), onPress: () => router.dismissTo('/') }} />
      )}
      {isReady && !isNothingPlanned && (
        <>
          {Object.values(check).flat().length === 0 && <Empty icon={CookingPot} text={t('nothing_to_check')} />}
          {byAisle(check.review).map((item) => <CheckRow key={keyOf(item)} item={item} />)}
          {check.spices.length > 0 && (
            <>
              <Text variant="section" accessibilityRole="header" style={styles.section}>
                {t('spices')}
              </Text>
              {check.spices.map((item) => <CheckRow key={keyOf(item)} item={item} isSpice />)}
            </>
          )}
          {check.have.length > 0 && (
            <>
              <Touchable
                accessibilityState={{ expanded: isHaveOpen }}
                onPress={() => setIsHaveOpen(!isHaveOpen)}
                style={styles.fold}
              >
                <Text variant="section">{t('have')}</Text>
                <Text variant="strong" color="textMuted" style={styles.count}>
                  {t('things', { count: check.have.length })}
                </Text>
                <View style={isHaveOpen && styles.unfolded}>
                  <Icon of={ChevronDown} color="textMuted" />
                </View>
              </Touchable>
              {isHaveOpen && byAisle(check.have).map((item) => <CheckRow key={keyOf(item)} item={item} />)}
            </>
          )}
        </>
      )}
    </Screen>
  );
}

const useStyles = createStyles(() => ({
  section: { paddingTop: 28, paddingBottom: 6, paddingHorizontal: GUTTER },
  fold: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, paddingHorizontal: GUTTER },
  count: { flex: 1 },
  unfolded: { transform: [{ rotate: '180deg' }] },
}));
