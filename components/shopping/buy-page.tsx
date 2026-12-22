import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { sortBy } from 'remeda';
import { arrange } from '@/components/list/arrange';
import { Page } from '@/components/native/page';
import { Placed, SectionHeader } from '@/components/native/section';
import { Empty, Pending } from '@/components/native/states';
import { BuyRow } from '@/components/shopping/buy-row';
import { DayRow } from '@/components/shopping/day-row';
import { asListRow } from '@/components/shopping/as-list-row';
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

  const addToList = async () => {
    setSaved(shopping);
    hideMessage();
    try {
      await save.mutateAsync();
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
      buttons={
        isReady
          ? [{
              label: buy.length || isUnfinished ? t('add') : t('finish'),
              isMain: true,
              isDisabled: !!saved || !canSave,
              onPress: () => void addToList(),
            }]
          : []
      }
    >
      {(scroll) =>
        isReady ? (
          <FlashList
            {...scroll}
            data={entries}
            keyExtractor={(entry) => (entry.type === 'aisle' ? entry.aisle.id : entry.row.id)}
            getItemType={({ type }) => type}
            ListHeaderComponent={isFirst && until ? <DayRow until={until} /> : null}
            renderItem={({ item: entry, index }) =>
              entry.type === 'aisle' ? (
                <SectionHeader aisle={entry.aisle.id} title={entry.aisle.name} />
              ) : (
                <Placed isFirst={entries[index - 1]?.type === 'aisle'} isLast={entries[index + 1]?.type !== 'row'}>
                  <BuyRow key={entry.row.id} item={items.get(entry.row.id)!} />
                </Placed>
              )
            }
            ListEmptyComponent={<Empty symbol="checked" text={t('nothing_to_buy')} />}
          />
        ) : (
          <ScrollView {...scroll}>
            <Pending query={buy ? catalog : query} />
          </ScrollView>
        )
      }
    </Page>
  );
}
