import { useQueries, useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, CalendarDays } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { capitalize } from 'remeda';
import { Days, type DaysRef } from '@/components/menu/days';
import { useReturnToChoice } from '@/components/menu/use-menu-sheets';
import { AccountButton } from '@/components/ui/account-button';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Screen } from '@/components/ui/screen';
import { Pending } from '@/components/ui/states';
import { monthMealsQuery } from '@/data/meals';
import { formatMonth, shiftMonth } from '@/date-tools';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

export default function MenuScreen() {
  const { t, i18n } = useTranslation('meals');
  const { present } = useSheets();
  const today = useToday();
  const days = useRef<DaysRef>(null);
  const [month, setMonth] = useState(() => shiftMonth(today, 0));
  const [wayBack, setWayBack] = useState<'up' | 'down' | null>(null);
  useReturnToChoice();
  const thisMonth = useQuery(monthMealsQuery(today));
  // The neighbours are ready before anybody scrolls there.
  useQueries({ queries: [-1, 0, 1].map((by) => monthMealsQuery(shiftMonth(month, by))) });

  const chooseDay = async () => {
    const day = await present('menu-month', { data: { month } });
    if (day) days.current?.show(day);
  };
  return (
    <Screen
      title={capitalize(formatMonth(month, i18n.language, today))}
      titleStyle="pinned"
      right={
        <>
          <IconButton icon={CalendarDays} label={t('calendar')} onPress={() => void chooseDay()} />
          <AccountButton />
        </>
      }
      dock={
        wayBack && (
          <Button
            variant="glass"
            icon={wayBack === 'up' ? ArrowUp : ArrowDown}
            title={capitalize(t('today'))}
            onPress={() => days.current?.show(today)}
            style={{ alignSelf: 'flex-end' }}
          />
        )
      }
    >
      {(scroll) =>
        thisMonth.data ? (
          <Days
            ref={days}
            scroll={scroll}
            onLook={(top, isTodayVisible) => {
              setMonth(shiftMonth(top, 0));
              setWayBack(isTodayVisible ? null : top > today ? 'up' : 'down');
            }}
          />
        ) : (
          <View style={scroll.contentContainerStyle}>
            <Pending query={thisMonth} />
          </View>
        )
      }
    </Screen>
  );
}
