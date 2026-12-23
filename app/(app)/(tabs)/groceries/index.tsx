import { useIsFocused, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { NotificationQuestion } from '@/components/account/notification-question';
import { arrange } from '@/components/list/arrange';
import { ItemRow } from '@/components/list/item-row';
import { useListVisit } from '@/components/list/list-top';
import { PackQuestion } from '@/components/list/pack-question';
import { ListSkeleton } from '@/components/list/list-skeleton';
import { useAddSearch } from '@/components/list/use-add-search';
import { useIsWaiting, WAITING_HEIGHT, WaitingSign } from '@/components/list/waiting-sign';
import { Button } from '@/components/native/button';
import { Page } from '@/components/native/page';
import { Placed, SectionHeader } from '@/components/native/section';
import { SteadyList } from '@/components/native/steady-list';
import { Empty, Pending } from '@/components/native/states';
import { PlanFirst, useIsNothingPlanned } from '@/components/shopping/plan-first';
import { BAR_GAP } from '@/constants/design';
import { useCheck, useClearBought, useList, useListSeen, useUncheck, type ListItemDTO } from '@/data/list';
import { findRow, nameOf } from '@/data/list-rows';
import { useCatalog, useProducts } from '@/data/products';
import { useAisles } from '@/hooks/use-aisles';
import { useDelayed } from '@/hooks/use-delayed';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { errorMessage } from '@/i18n/error-messages';
import { ApiError } from '@/lib/errors';
import { showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

export default function ListScreen() {
  const { t } = useTranslation(['common', 'list']);
  const styles = useStyles();
  const router = useRouter();
  const { present } = useSheets();
  const list = useList();
  const catalog = useCatalog();
  const aisles = useAisles();
  const today = useToday();
  useListSeen(useIsFocused());

  const isUnsent = useIsWaiting();
  const check = useCheck();
  const uncheck = useUncheck();
  const clear = useClearBought();
  // The thing whose pack is asked about: always the last one bought.
  const [askedId, setAskedId] = useState('');

  const isNothingPlanned = useIsNothingPlanned();
  const [isPlanFirst, setIsPlanFirst] = useState(false);
  const openShopping = () => {
    if (isNothingPlanned) setIsPlanFirst(true);
    else router.push('/shopping');
  };

  const rows = list.data ?? [];
  // The names of the aisles come with the catalogue. When it fails, the things are there without them.
  const isReady = !!list.data && (!rows.length || aisles.length > 0 || !catalog.isLoading || catalog.failureCount > 0);
  const isLoading = useDelayed(!isReady) || !isReady;
  const asked = findRow(rows, askedId);
  const entries = arrange(rows, aisles, today);

  const toggle = ({ id, checked_at }: ListItemDTO) => {
    setAskedId(checked_at ? '' : id);
    if (checked_at) uncheck(id);
    else check(id);
  };
  const open = async (row: ListItemDTO) => {
    const boughtId = await present('list-item', { data: { id: row.id, name: nameOf(row) } });
    if (boughtId) setAskedId(boughtId);
  };
  const visit = useListVisit();
  const search = useAddSearch();
  const clearBought = {
    label: t('list:clear_bought'),
    isLoading: clear.isPending,
    onPress: () => {
      if (clear.isPending) return;
      clear.mutate(undefined, {
        onError: (error) =>
          showMessage({ text: `${t('list:not_cleared')} ${errorMessage(error, t)}`, isOffline: !(error instanceof ApiError) }),
      });
    },
  };
  const bought = rows.filter(({ checked_at }) => checked_at).length;
  // Nothing to buy is something else after some shopping than at the very beginning.
  const hasShopped = !!useProducts().data?.some(({ last_bought_at }) => last_bought_at);

  return (
    <Page
      isTab
      title={t('tabs.list')}
      buttons={[{ label: t('list:shopping'), onPress: openShopping }]}
      search={search}
      add={{ label: t('list:add') }}
      question={
        <>
          {isUnsent && <WaitingSign />}
          {isPlanFirst && isNothingPlanned ? (
            <PlanFirst onClose={() => setIsPlanFirst(false)} />
          ) : asked?.checked_at && asked.ask_pack ? (
            <PackQuestion row={asked} />
          ) : (
            <NotificationQuestion />
          )}
        </>
      }
    >
      {(scroll, top) =>
        isLoading ? (
          <ScrollView {...scroll}>
            <Pending query={list.data ? catalog : list} what={t('list:not_loaded')} skeleton={<ListSkeleton />} />
          </ScrollView>
        ) : (
          <SteadyList
            scroll={scroll}
            top={top}
            resetKey={visit}
            data={entries}
            keyExtractor={(entry) => (entry.type === 'aisle' ? entry.aisle.id : entry.row.id)}
            getItemType={({ type }) => type}
            renderItem={({ item: entry, index }) =>
              entry.type === 'aisle' ? (
                <SectionHeader aisle={entry.aisle.id} title={entry.aisle.name} />
              ) : (
                <Placed isFirst={entries[index - 1]?.type !== 'row'} isLast={entries[index + 1]?.type !== 'row'}>
                  {/* The key keeps a reused row from showing the tick and the swipe of the previous one. */}
                  <ItemRow
                    key={entry.row.id}
                    row={entry.row}
                    onToggle={() => toggle(entry.row)}
                    onOpen={() => void open(entry.row)}
                    onPart={() => setAskedId(entry.row.id)}
                  />
                </Placed>
              )
            }
            ListEmptyComponent={
              hasShopped ? (
                <Empty isDone symbol="list" text={t('list:all_bought')} detail={t('list:all_bought_detail')} />
              ) : (
                <Empty symbol="list" text={t('list:empty')} detail={t('list:empty_detail')} />
              )
            }
            ListFooterComponent={
              <>
                {bought > 0 && bought === rows.length && (
                  <Empty isDone isAfterList symbol="list" text={t('list:done')} detail={t('list:done_detail')} action={clearBought} />
                )}
                {bought > 0 && bought < rows.length && (
                  <View style={styles.clear}>
                    <Button title={clearBought.label} isLoading={clearBought.isLoading} onPress={clearBought.onPress} />
                  </View>
                )}
                {/* The last row can also be moved above the sign. */}
                {isUnsent && <View style={styles.aboveSign} />}
              </>
            }
          />
        )
      }
    </Page>
  );
}

const useStyles = createStyles(() => ({
  clear: { alignItems: 'center', paddingTop: 28 },
  aboveSign: { height: WAITING_HEIGHT + BAR_GAP },
}));
