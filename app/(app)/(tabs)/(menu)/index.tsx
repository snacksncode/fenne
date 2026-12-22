import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import { useIsFocused, useRouter, useScrollToTop } from 'expo-router';
import { useStore } from 'jotai';
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { capitalize } from 'remeda';
import type { Day } from '@/components/menu/arrange';
import { DayRow } from '@/components/menu/day-row';
import { DayCell, DayScroll, DayScroller } from '@/components/menu/day-scroll';
import { useDayScroll } from '@/components/menu/use-day-scroll';
import { useDayTitle } from '@/components/menu/use-day-title';
import { landedAtom } from '@/components/menu/use-meal-changes';
import { useMenuDays } from '@/components/menu/use-menu-days';
import { Page } from '@/components/native/page';
import { Pending } from '@/components/native/states';
import { monthMealsQuery } from '@/data/meals';
import { formatMonth, monthsUntil } from '@/date-tools';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** How far the top has to be pulled to show earlier days. */
const PULL = 24;

export default function MenuScreen() {
  const { t, i18n } = useTranslation(['meals', 'common']);
  const router = useRouter();
  const { present } = useSheets();
  const isFocused = useIsFocused();
  const today = useToday();
  const dayTitle = useDayTitle();
  const thisMonth = useQuery(monthMealsQuery(today));
  const { days, hasPast, showEarlier, showLater, reach } = useMenuDays(today);
  const list = useRef<FlashListRef<Day>>(null);
  const scrollOf = useDayScroll(list, days);
  const dragStart = useRef(0);
  const [seen, setSeen] = useState([today]);
  const isThisMonth = monthsUntil(seen[0], today) === 0;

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

  const add = (date: string) => router.push({ pathname: '/add-meal', params: { date } });
  const openCalendar = async () => {
    const day = await present('menu-day', { data: { title: t('calendar') } });
    if (day) show(day);
  };
  return (
    <Page
      isTab
      // Far from today, days alone would not say which month it is.
      title={isThisMonth ? t('common:tabs.menu') : capitalize(formatMonth(seen[0], i18n.language, seen[0]))}
      buttons={[
        ...(seen.includes(today) ? [] : [{ label: dayTitle(today), onPress: () => show(today) }]),
        { label: t('calendar'), symbol: 'calendar', onPress: () => void openCalendar() },
      ]}
      add={{
        label: t('add_dish'),
        // The nearest gap in what is on the screen. Touching a date adds to that day.
        onPress: () => {
          const first = scrollOf.first() ?? today;
          const ahead = days.filter(({ date }) => date >= today && date >= first);
          add(ahead.find(({ meals }) => !meals.length)?.date ?? today);
        },
      }}
    >
      {(scroll) =>
        !thisMonth.data ? (
          <ScrollView {...scroll}>
            <Pending query={thisMonth} />
          </ScrollView>
        ) : (
          <DayScroll>
            <FlashList
              {...scroll}
              ref={list}
              data={days}
              keyExtractor={({ date }) => date}
              renderScrollComponent={DayScroller}
              CellRendererComponent={DayCell}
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
              onViewableItemsChanged={({ viewableItems }) => {
                if (viewableItems.length) setSeen(viewableItems.map(({ item }) => item.date));
              }}
              renderItem={({ item, index }) => <DayRow day={item} isFirst={index === 0} onAdd={() => add(item.date)} />}
            />
          </DayScroll>
        )
      }
    </Page>
  );
}
