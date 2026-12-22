import { FlashList } from '@shopify/flash-list';
import { focusManager } from '@tanstack/react-query';
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import { ShoppingBasket } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { NotificationQuestion } from '@/components/account/notification-question';
import { arrange } from '@/components/list/arrange';
import { ItemRow } from '@/components/list/item-row';
import { PackQuestion } from '@/components/list/pack-question';
import { ShoppingButton } from '@/components/list/shopping-button';
import { AccountButton } from '@/components/ui/account-button';
import { AddBar } from '@/components/ui/add-bar';
import { AisleHeader } from '@/components/ui/aisle';
import { Button } from '@/components/ui/button';
import { LargeTitle, Screen } from '@/components/ui/screen';
import { Empty, Pending } from '@/components/ui/states';
import { GUTTER } from '@/constants/layout';
import { useMe } from '@/data/account';
import {
  useCheck, useClearBought, useList, useListSeen, useRemoveFromList, useRestoreToList, useUncheck, useUndoClearBought,
  type ListItemDTO,
} from '@/data/list';
import { findRow } from '@/data/list-rows';
import { useCatalog } from '@/data/products';
import { useAisles } from '@/hooks/use-aisles';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { hideMessage, showError, showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

export default function ListScreen() {
  const { t } = useTranslation(['common', 'list', 'account']);
  const styles = useStyles();
  const router = useRouter();
  const { present } = useSheets();
  const list = useList();
  const catalog = useCatalog();
  const aisles = useAisles();
  const today = useToday();
  const me = useMe().data?.id;
  const openedAt = useOpenedAt();
  useListSeen(useIsFocused());

  const check = useCheck();
  const uncheck = useUncheck();
  const remove = useRemoveFromList();
  const restore = useRestoreToList();
  const clear = useClearBought();
  const undoClear = useUndoClearBought();
  // The thing whose pack is asked about: always the last one bought.
  const [askedId, setAskedId] = useState('');

  const rows = list.data ?? [];
  const asked = findRow(rows, askedId);

  const toggle = ({ id, checked_at }: ListItemDTO) => {
    hideMessage();
    setAskedId(checked_at ? '' : id);
    if (checked_at) uncheck(id);
    else check(id);
  };
  const open = async ({ id, label, product }: ListItemDTO) => {
    const boughtId = await present('list-item', { data: { id, name: label ?? product.name } });
    if (boughtId) setAskedId(boughtId);
  };
  const removeRow = (row: ListItemDTO) => {
    remove(row.id);
    showMessage({ text: t('list:removed', { name: row.label ?? row.product.name }), undo: () => restore(row) });
  };
  const clearBought = () =>
    clear.mutate(undefined, {
      onSuccess: (ids) => showMessage({ text: t('list:cleared'), undo: () => undoClear.mutateAsync(ids) }),
      onError: (error) => showError(error, t),
    });

  return (
    <Screen
      title={t('tabs.list')}
      right={
        <>
          {rows.length > 0 && <ShoppingButton />}
          <AccountButton />
        </>
      }
      dock={
        <>
          {asked?.checked_at && asked.ask_pack ? <PackQuestion row={asked} /> : <NotificationQuestion />}
          <AddBar label={t('list:add')} onPress={() => void present('list-add')} />
        </>
      }
    >
      {(scroll) =>
        // Without the catalogue nobody knows the names of aisles.
        !list.data || !aisles.length ? (
          <ScrollView {...scroll}>
            <LargeTitle>{t('tabs.list')}</LargeTitle>
            <Pending query={list.data ? catalog : list} />
          </ScrollView>
        ) : (
          <FlashList
            {...scroll}
            data={arrange(rows, aisles, today)}
            keyExtractor={(entry) => (entry.type === 'aisle' ? entry.aisle.id : entry.row.id)}
            getItemType={({ type }) => type}
            renderItem={({ item: entry }) =>
              entry.type === 'aisle' ? (
                <AisleHeader aisle={entry.aisle.id} name={entry.aisle.name} />
              ) : (
                // The key keeps a reused row from showing the tick and the swipe of the previous one.
                <ItemRow
                  key={entry.row.id}
                  row={entry.row}
                  isNew={!!entry.row.added_by && entry.row.added_by.id !== me && entry.row.added_at > openedAt}
                  onToggle={() => toggle(entry.row)}
                  onOpen={() => void open(entry.row)}
                  onRemove={() => removeRow(entry.row)}
                />
              )
            }
            ListHeaderComponent={<LargeTitle>{t('tabs.list')}</LargeTitle>}
            ListEmptyComponent={
              <Empty
                icon={ShoppingBasket}
                text={t('list:empty')}
                action={{ label: t('list:shopping'), onPress: () => router.push('/shopping') }}
              />
            }
            ListFooterComponent={
              rows.length ? (
                <View style={styles.footer}>
                  {rows.some(({ checked_at }) => checked_at) && (
                    <Button variant="secondary" title={t('list:clear_bought')} isLoading={clear.isPending} onPress={clearBought} />
                  )}
                  <Button variant="secondary" title={t('account:aisle_order')} onPress={() => router.push('/aisles')} />
                </View>
              ) : null
            }
          />
        )
      }
    </Screen>
  );
}

/** Since when the person has been looking at the screen without a break. */
function useOpenedAt() {
  const [openedAt, setOpenedAt] = useState(() => new Date().toISOString());
  useFocusEffect(
    useCallback(() => {
      const start = () => setOpenedAt(new Date().toISOString());
      start();
      return focusManager.subscribe(start);
    }, [])
  );
  return openedAt;
}

const useStyles = createStyles(() => ({
  footer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 24, paddingHorizontal: GUTTER },
}));
