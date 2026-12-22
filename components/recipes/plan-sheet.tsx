import { useRef, useState } from 'react';
import { CategoryChips } from '@/components/menu/category-chips';
import { MonthCalendar } from '@/components/menu/month-calendar';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { Sheet } from '@/components/ui/sheet';
import { useToday } from '@/hooks/use-today';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** Puts a recipe in the Menu. Touching a day is enough. */
export function PlanSheet({ data: { recipe } }: SheetProps<'recipe-plan'>) {
  const today = useToday();
  const { dismiss } = useSheets();
  const { add } = useMealChanges();
  const [category, setCategory] = useState(recipe.meal_types[0] ?? 'lunch');
  const isSaving = useRef(false);

  const plan = async (date: string) => {
    if (isSaving.current) return;
    isSaving.current = true;
    const isSaved = await add(recipe.name, { date, category, recipe_id: recipe.id });
    isSaving.current = false;
    if (isSaved) void dismiss('recipe-plan');
  };
  return (
    <Sheet title={recipe.name}>
      <CategoryChips value={category} onChange={setCategory} />
      <MonthCalendar month={today} onSelect={(day) => void plan(day)} />
    </Sheet>
  );
}
