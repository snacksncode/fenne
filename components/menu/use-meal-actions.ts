import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import type { MealDTO } from '@/data/meals';
import { useSheets } from '@/lib/sheet-context';

/** What can be done with a meal, the same in the menu of its row and in its sheet. */
export function useMealActions(meal: MealDTO) {
  const { t } = useTranslation('meals');
  const router = useRouter();
  const { present, dismissAll } = useSheets();
  const { move, swap, remove } = useMealChanges();
  /** From the recipe of the meal back to the Menu. */
  const leave = () => {
    if (router.canDismiss()) router.dismissAll();
  };
  const finish = async (change: () => Promise<boolean>) => {
    void dismissAll();
    if (await change()) leave();
  };
  return {
    move: async () => {
      const day = await present('menu-day', { data: { title: t('move'), selected: meal.date } });
      if (day && day !== meal.date) await finish(() => move(meal, day));
    },
    swap: async () => {
      const other = await present('meal-swap', { data: { meal } });
      if (other) await finish(() => swap(meal, other));
    },
    changeDish: async () => {
      await dismissAll();
      leave();
      router.push({ pathname: '/add-meal', params: { date: meal.date, meal: meal.id } });
    },
    remove: () => finish(() => remove(meal)),
  };
}
