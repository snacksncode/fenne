import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import { useIsFocused, useRouter, useScrollToTop } from 'expo-router';
import { useStore } from 'jotai';
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { keyOf, type Entry } from '@/components/menu/arrange';
import { MealRow } from '@/components/menu/meal-row';
import { useDayScroll } from '@/components/menu/use-day-scroll';
import { useDayTitle } from '@/components/menu/use-day-title';
import { landedAtom } from '@/components/menu/use-meal-changes';
import { useMenuDays } from '@/components/menu/use-menu-days';
import { Page } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { Placed, SectionHeader } from '@/components/native/section';
import { Pending } from '@/components/native/states';
import { monthMealsQuery } from '@/data/meals';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** How far the top has to be pulled to show earlier days. */
const PULL = 24;

export default function MenuScreen() {
  const { t } = useTranslation(['meals', 'common']);
  const router = useRouter();
  const { present } = useSheets();
  const isFocused = useIsFocused();
  const today = useToday();
  const dayTitle = useDayTitle();
  const thisMonth = useQuery(monthMealsQuery(today));
  const { entries, hasPast, showEarlier, showLater, reach } = useMenuDays(today);
  const list = useRef<FlashListRef<Entry>>(null);
  const scrollOf = useDayScroll(list, entries);
  const dragStart = useRef(0);
  const [isTodaySeen, setIsTodaySeen] = useState(true);

  const show = (day: string) => {
    reach(day);
    scrollOf.show(day);
  };
  // The tab pressed again leads to today, also when earlier days are above it.
  const top = useRef<{ scrollToTop: () => void }>(null);
  useImperativeHandle(top, () => ({ scrollToTop: () => show(today) }));
  useScrollToTop(top);

  const showLanded = useEffectEvent((day: string) => {
    // From another screen people come back to where they were.
    if (isFocused && !scrollOf.isSeen(day)) show(day);
  });
  const store = useStore();
  useEffect(() => store.sub(landedAtom, () => showLanded(store.get(landedAtom).date)), [store]);

  const openCalendar = async () => {
    const day = await present('menu-day', { data: { title: t('calendar') } });
    if (day) show(day);
  };
  return (
    <Page
      isTab
      title={t('common:tabs.menu')}
      buttons={[
        ...(isTodaySeen ? [] : [{ label: dayTitle(today), onPress: () => show(today) }]),
        { label: t('calendar'), symbol: 'calendar', onPress: () => void openCalendar() },
      ]}
    >
      {(scroll) =>
        !thisMonth.data ? (
          <ScrollView {...scroll}>
            <Pending query={thisMonth} />
          </ScrollView>
        ) : (
          <FlashList
            {...scroll}
            ref={list}
            data={entries}
            keyExtractor={keyOf}
            getItemType={({ type }) => type}
            // The bar covers the beginning of the list, so today at the top is a place before it.
            scrollToOverflowEnabled
            scrollsToTop={!hasPast}
            onScrollBeginDrag={({ nativeEvent }) => {
              dragStart.current = nativeEvent.contentOffset.y;
              scrollOf.hold();
            }}
            onScroll={(event) => {
              const { nativeEvent } = event;
              scroll.onScroll?.(event);
              scrollOf.keepTop(nativeEvent.contentOffset.y);
              const isPulled = dragStart.current < 0 && nativeEvent.contentOffset.y < dragStart.current - PULL;
              if (!hasPast && isPulled) showEarlier();
            }}
            onStartReached={() => {
              if (hasPast) showEarlier();
            }}
            onEndReached={showLater}
            onViewableItemsChanged={({ viewableItems }) => setIsTodaySeen(viewableItems.some(({ item }) => item.date === today))}
            renderItem={({ item: entry, index }) =>
              entry.type === 'title' ? (
                <SectionHeader title={dayTitle(entry.date)} />
              ) : (
                <Placed isFirst={entries[index - 1]?.type === 'title'} isLast={entry.type === 'add'}>
                  {entry.type === 'meal' ? (
                    // The key keeps a reused row from showing the swipe of the previous one.
                    <MealRow key={entry.meal.id} meal={entry.meal} isPast={entry.date < today} />
                  ) : (
                    <Row
                      name={t('add')}
                      isMuted
                      onPress={() => router.push({ pathname: '/add-meal', params: { date: entry.date } })}
                    />
                  )}
                </Placed>
              )
            }
          />
        )
      }
    </Page>
  );
}
