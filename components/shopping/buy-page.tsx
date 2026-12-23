import { useNavigation, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';
import { sortBy } from 'remeda';
import { arrange } from '@/components/list/arrange';
import { ListSkeleton } from '@/components/list/list-skeleton';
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
import { useDelayed } from '@/hooks/use-delayed';
import { useToday } from '@/hooks/use-today';
import { errorMessage } from '@/i18n/error-messages';
import { ApiError, isFinalError } from '@/lib/errors';
import { hideMessage, showMessage } from '@/lib/message';

type Props = {
  shopping: ReturnType<typeof useShopping>;
  /** There was nothing to look at in the kitchen, so the days are chosen here. */
  isFirst?: boolean;
  /** The screen around it must not go to another step in the meantime. */
  onSaving?: (isSaving: boolean) => void;
};

/** What is missing for the meals, as on the List. Nothing is saved before "Dodaj na Listę". */
export function BuyPage({ shopping, isFirst = false, onSaving }: Props) {
  const { t } = useTranslation('shopping');
  const router = useRouter();
  const navigation = useNavigation();
  const today = useToday();
  const catalog = useCatalog();
  // There are many spices and all of them are small, so they do not stand between the other things.
  const aisles = sortBy(useAisles(), ({ id }) => id === 'przyprawy');
  const save = useSaveShopping();
  // Saving counts everything again and starts a new shopping, which must not flash on the way out. It also stays after a
  // lost answer, because then the same has to be sent once more.
  const [saved, setSaved] = useState<typeof shopping | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  // Two quick touches come before the button is drawn as busy.
  const isSending = useRef(false);
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
  }, []);
  const { until, planned, check, buy, canSave, isUnfinished, query } = saved ?? shopping;

  const days = useDayButton(isFirst ? until : null);

  const addToList = async () => {
    if (isSending.current) return;
    // "Dalej" was in the same place, so this may be its second touch.
    if (!isFirst && Date.now() - shownAt.current < AFTER_NEXT) return;
    const hold = (isSaving: boolean) => {
      isSending.current = isSaving;
      setIsBusy(isSaving);
      if (isSaving) setSaved((last) => last ?? shopping);
      onSaving?.(isSaving);
    };
    hold(true);
    hideMessage();
    try {
      await save.mutateAsync();
      showListFromTop();
      // Somebody who has gone elsewhere in the meantime stays there.
      if (navigation.isFocused()) router.dismissTo('/groceries');
      else {
        hold(false);
        setSaved(null);
      }
    } catch (error) {
      hold(false);
      if (isFinalError(error as Error)) setSaved(null);
      const text = `${t('not_saved')} ${errorMessage(error as Error, t)}`;
      showMessage({ text, isOffline: !(error instanceof ApiError) });
    }
  };

  const isReady = !!buy && aisles.length > 0;
  const isWaiting = useDelayed(!isReady);
  const isOnList = Object.values(check ?? {})
    .flat()
    .some(({ missing, answer, reminder }) => missing || answer?.answer === 'gone' || reminder);
  const items = new Map(buy?.map((item) => [String(item.product.id), item]));
  const entries = isReady ? arrange(buy.map(asListRow), aisles, today) : [];
  return (
    <Page
      hasLargeTitle
      title={t('buy')}
      buttons={days}
      footer={
        <Button
          variant="main"
          title={!isReady || buy.length || isUnfinished ? t('add') : t('finish')}
          isLoading={isBusy}
          isDisabled={!isReady || !canSave}
          onPress={() => void addToList()}
          style={styles.main}
        />
      }
    >
      {(scroll, top) =>
        isReady && !isWaiting ? (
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
            ListEmptyComponent={
              <Empty
                symbol={planned !== 'here' ? 'calendar' : isOnList ? 'list' : 'home'}
                isDone={planned === 'here'}
                text={t(planned !== 'here' ? 'nothing_to_buy' : isOnList ? 'all_on_list' : 'all_at_home')}
              />
            }
          />
        ) : (
          <ScrollView {...scroll}>
            <PageTitle>{t('buy')}</PageTitle>
            <Pending
              // Another day starts without the failure of the previous one.
              key={until}
              query={buy ? catalog : query}
              what={t('not_loaded')}
              skeleton={<ListSkeleton />}
            />
          </ScrollView>
        )
      }
    </Page>
  );
}

const AFTER_NEXT = 600;
const styles = StyleSheet.create({ main: { flex: 1 } });
