import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { sortBy } from 'remeda';
import { Button } from '@/components/native/button';
import { Page } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Empty, Pending } from '@/components/native/states';
import { BuyPage } from '@/components/shopping/buy-page';
import { CheckRow, CheckSkeleton } from '@/components/shopping/check-row';
import { useDayButton } from '@/components/shopping/use-day-button';
import { useCatalog } from '@/data/products';
import { useShopping, type CheckItem } from '@/data/shopping';
import { useAisles } from '@/hooks/use-aisles';
import { useDelayed } from '@/hooks/use-delayed';

const keyOf = ({ product, frozen }: CheckItem) => `${product.id}-${frozen}`;

/** The first step: a look at what Fenne is not sure about. Without such things it is already the second one. */
export default function ShoppingScreen() {
  const { t } = useTranslation(['shopping', 'common']);
  const router = useRouter();
  const catalog = useCatalog();
  const aisles = useAisles().map(({ id }) => id);
  const shopping = useShopping();
  const { until, planned, check, buy, canSave, query, count } = shopping;
  const days = useDayButton(until);
  const [isHaveOpen, setIsHaveOpen] = useState(false);

  // Decided once for the chosen days, so that the screen does not change under a finger when something is counted again.
  const [step, setStep] = useState<{ until?: string | null; isCheck: boolean }>();
  // Also not while it is being saved, because that starts a new shopping.
  const [isSaving, setIsSaving] = useState(false);
  if (check && canSave && !isSaving && step?.until !== until)
    setStep({ until, isCheck: check.review.length + check.spices.length > 0 });

  const isReady = !!check && !!step && aisles.length > 0;
  const isWaiting = useDelayed(!isReady);
  // Something with "przypomnij" can be here also without meals.
  const isNoMeals = !!check && planned !== 'here' && !buy?.length && !check.review.length && !check.spices.length;
  // It also waits for another day by itself, so that the title stays.
  if (isSaving || (step && !step.isCheck && !isNoMeals)) {
    return <BuyPage shopping={shopping} isFirst onSaving={setIsSaving} />;
  }

  const byAisle = (items: CheckItem[]) => sortBy(items, ({ product }) => aisles.indexOf(product.aisle));
  const next = () => {
    void count();
    router.push('/shopping/buy');
  };
  return (
    <Page
      hasLargeTitle
      title={isNoMeals ? t('buy') : t('check')}
      barTitle={isNoMeals ? undefined : t('check_bar')}
      buttons={days}
      footer={
        !isNoMeals && (
          <Button variant="main" title={t('next')} isDisabled={!isReady} onPress={next} style={styles.main} />
        )
      }
    >
      {!isNoMeals && (!isReady || isWaiting) && (
        <Pending
          // Another day starts without the failure of the previous one.
          key={until}
          query={check ? catalog : query}
          what={t('not_loaded')}
          skeleton={<CheckSkeleton />}
        />
      )}
      {isNoMeals && (
        <Empty
          symbol={planned === 'later' ? 'calendar' : undefined}
          text={t(planned === 'later' ? 'no_meals' : 'nothing_planned')}
          detail={planned === 'later' ? undefined : t('nothing_planned_more')}
          action={{ label: t('common:tabs.menu'), onPress: () => router.dismissTo('/') }}
        />
      )}
      {isReady && !isWaiting && !isNoMeals && (
        <>
          <Section>
            {byAisle(check.review).map((item) => (
              <CheckRow key={keyOf(item)} item={item} />
            ))}
          </Section>
          <Section title={t('spices')}>
            {check.spices.map((item) => (
              <CheckRow key={keyOf(item)} item={item} isSure />
            ))}
          </Section>
          {check.have.length > 0 && (
            <Section>
              <Row name={t('have')} isExpanded={isHaveOpen} onPress={() => setIsHaveOpen(!isHaveOpen)} />
              {isHaveOpen && byAisle(check.have).map((item) => <CheckRow key={keyOf(item)} item={item} isSure />)}
            </Section>
          )}
        </>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({ main: { flex: 1 } });
