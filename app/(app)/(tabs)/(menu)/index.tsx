import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUIDE_HEIGHT } from '@/components/guide/guide-bar';
import { CalendarHeader } from '@/components/menu/calendar-header';
import { DayPage } from '@/components/menu/day-page';
import { DayPages } from '@/components/menu/day-pages';
import { DishOptions, type Raised } from '@/components/menu/dish-options';
import { useDayPager } from '@/components/menu/use-day-pager';
import { useMenuMonths } from '@/components/menu/use-menu-months';
import { DockButton, useTabsBottom } from '@/components/ui/bars';
import { Portal } from '@/components/ui/portal';
import { useTimersHeight } from '@/components/ui/timers';
import { BAR_GAP, FLOAT, TAB_BAR_HEIGHT } from '@/constants/design';
import { mealKey, usePrepareSuggestions } from '@/data/meals';
import { fromDayNumber, toDayNumber } from '@/date-tools';
import { useGuide } from '@/hooks/use-guide';
import { useColors } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { go } from '@/lib/navigation';
import { useAskedDay, useTabAgain } from '@/lib/tab-signals';

/** The planned dishes, a page for every day. The calendar has no end in the past and in the future. */
export default function MenuScreen() {
  const { t } = useTranslation('meals');
  const c = useColors();
  const { top } = useSafeAreaInsets();
  const tabs = useTabsBottom() + TAB_BAR_HEIGHT + BAR_GAP;
  const today = useToday();
  const pager = useDayPager(today);
  usePrepareSuggestions(fromDayNumber(pager.shown.day), today);
  const { byDay, mealsOf, failureOf } = useMenuMonths(pager.months);
  const [raised, setRaised] = useState<Raised>();
  /** Its card hides only once the raised one is drawn over it. */
  const [hidden, setHidden] = useState<number>();
  /** It stands above the tabs, as the timers do, so the plus is higher. */
  const hasGuide = !!useGuide();
  const timers = useTimersHeight();

  useTabAgain('menu', () => pager.jump(toDayNumber(today)));
  useAskedDay((date) => pager.jump(toDayNumber(date)));

  return (
    <View style={{ flex: 1, backgroundColor: c.page, paddingTop: top + 4 }}>
      <CalendarHeader pager={pager} today={today} byDay={byDay} />
      <View style={{ flex: 1 }}>
        <DayPages pager={pager}>
          {(date) => <DayPage date={date} meals={mealsOf(date)} failure={failureOf(date)} hidden={date === raised?.meal.date ? hidden : undefined} onRaise={setRaised} />}
        </DayPages>
      </View>

      <View pointerEvents="box-none" style={{ position: 'absolute', right: FLOAT, bottom: tabs + (timers || (hasGuide ? GUIDE_HEIGHT + BAR_GAP : 0)) }}>
        <DockButton isMain label={t('add_dish')} Icon={Plus} onPress={() => go.addDish(fromDayNumber(pager.shown.day))} />
      </View>

      {raised && (
        <Portal>
          <DishOptions
            key={raised.meal.id}
            raised={raised}
            onShown={() => setHidden(mealKey(raised.meal.id))}
            onClosed={() => {
              setRaised(undefined);
              setHidden(undefined);
            }}
          />
        </Portal>
      )}
    </View>
  );
}
