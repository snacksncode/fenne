import { useState } from 'react';
import { moveTo } from '@/components/menu/arrange';
import type { MealDTO } from '@/data/meals';
import { haptics } from '@/lib/haptics';

export function useArranging(start: MealDTO[], days: string[]) {
  const [plan, setPlan] = useState(start);
  const [held, setHeld] = useState<{ id: number; day: number }>();
  const [last, setLast] = useState<number>();
  const shown = held ? moveTo(plan, held.id, days[held.day]!) : plan;
  const swapped = held && shown.find((dish) => dish.id !== held.id && plan.some((before) => before.id === dish.id && before.date !== dish.date))?.id;
  return {
    shown, held, last, swapped,
    grab: (id: number) => {
      haptics.tap();
      setPlan(shown);
      setHeld({ id, day: days.indexOf(shown.find((dish) => dish.id === id)!.date) });
      setLast(id);
    },
    over: (id: number, day: number) => {
      haptics.select();
      setHeld({ id, day });
    },
    drop: (id: number, day: number) => {
      haptics.tap();
      setPlan((before) => moveTo(before, id, days[day]!));
      setHeld(undefined);
    },
    move: (id: number, day: number) => {
      haptics.select();
      setPlan(moveTo(shown, id, days[day]!));
      setLast(id);
    },
  };
}
