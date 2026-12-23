import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';
import { sortBy } from 'remeda';
import { arrange } from '@/components/list/arrange';
import { showListFromTop } from '@/components/list/list-top';
import { Button } from '@/components/native/button';
import { Page, PageTitle } from '@/components/native/page';
import { Placed, SectionHeader } from '@/components/native/section';
import { SteadyList } from '@/components/native/steady-list';
import { Empty, Pending } from '@/components/native/states';
import { BuyRow } from '@/components/shopping/buy-row';
import { asListRow } from '@/components/shopping/as-list-row';
import { useDayButton } from '@/components/shopping/use-day-button';
import { useCatalog } from '@/data/products';
import { useSaveShopping, type useShopping } from '@/data/shopping';
import { useAisles } from '@/hooks/use-aisles';
import { useToday } from '@/hooks/use-today';
import { hideMessage, showError } from '@/lib/message';

type Props = {
  shopping: ReturnType<typeof useShopping>;
  /** There was nothing to look at in the kitchen, so the days are chosen here. */
  isFirst?: boolean;
};

/** What is missing for the meals, as on the List. Nothing is saved before "Dodaj na Listę". */
export function BuyPage({ shopping, isFirst = false }: Props) {
  const { t } = useTranslation('shopping');
  const router = useRouter();
  const today = useToday();
  const catalog = useCatalog();
  // There are many spices and all of them are small, so they do not stand between the other things.
  const aisles = sortBy(useAisles(), ({ id }) => id === 'przyprawy');
  const save = useSaveShopping();
  // Saving counts everything again and starts a new shopping, which must not flash on the way out.
  const [saved, setSaved] = useState<typeof shopping | null>(null);
  const { until, buy, canSave, isUnfinished, query } = saved ?? shopping;

  const days = useDayButton(isFirst ? until : null);

  const addToList = async () => {
    setSaved(shopping);
    hideMessage();
    try {
      await save.mutateAsync();
      showListFromTop();
      router.dismissTo('/groceries');
    } catch (error) {
      setSaved(null);
      showError(error as Error, t);
    }
  };

  const isReady = !!buy && aisles.length > 0;
  const items = new Map(buy?.map((item) => [String(item.product.id), item]));
  const entries = isReady ? arrange(buy.map(asListRow), aisles, today) : [];
  return (
    <Page
      hasLargeTitle
      title={t('buy')}
      buttons={days}
      footer={
        isReady && (
          <Button
            variant="main"
            title={buy.length || isUnfinished ? t('add') : t('finish')}
            isLoading={!!saved}
            isDisabled={!canSave}
            onPress={() => void addToList()}
            style={styles.main}
          />
        )
      }
    >
      {(scroll, top) =>
        isReady ? (
          <SteadyList
            scroll={scroll}
            top={top}
            data={entries}
            keyExtractor={(entry) => (entry.type === 'aisle' ? entry.aisle.id : entry.row.id)}
            getItemType={({ type }) => type}
            renderItem={({ item: entry, index }) =>
              entry.type === 'aisle' ? (
                <SectionHeader aisle={entry.aisle.id} title={entry.aisle.name} />
              ) : (
                <Placed isFirst={entries[index - 1]?.type === 'aisle'} isLast={entries[index + 1]?.type !== 'row'}>
                  <BuyRow key={entry.row.id} item={items.get(entry.row.id)!} />
                </Placed>
              )
            }
            ListHeaderComponent={<PageTitle>{t('buy')}</PageTitle>}
            ListEmptyComponent={<Empty text={t('nothing_to_buy')} />}
          />
        ) : (
          <ScrollView {...scroll}>
            <PageTitle>{t('buy')}</PageTitle>
            <Pending query={buy ? catalog : query} />
          </ScrollView>
        )
      }
    </Page>
  );
}

const styles = StyleSheet.create({ main: { flex: 1 } });
