import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAmounts } from '@/components/products/amounts';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { SettingRow } from '@/components/ui/setting-row';
import { Text } from '@/components/ui/text';
import type { ListItemDTO } from '@/data/list';
import { useRecipes } from '@/data/recipes';
import { formatRelativeDay } from '@/date-tools';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

export const chevron = <Icon of={ChevronRight} size={20} color="outline" />;

type MealsProps = { productId: number | null; meals: ListItemDTO['meals'] };

/** The meals that something is for. */
export function MealFacts({ productId, meals }: MealsProps) {
  const { t } = useTranslation('list');
  if (!meals.length) return null;
  return (
    <>
      <Text variant="heading" accessibilityRole="header" style={{ paddingTop: 6, paddingBottom: 8 }}>
        {t('for_meals')}
      </Text>
      <MealRows productId={productId} meals={meals} />
    </>
  );
}

/** Each meal with its day and the amount from its recipe. */
export function MealRows({ productId, meals }: MealsProps) {
  const { t } = useTranslation();
  const { format } = useAmounts();
  const today = useToday();
  const open = useOpenScreen();
  const { data: recipes = [] } = useRecipes();

  const amountIn = (recipeId: number) =>
    recipes
      .find(({ id }) => id === recipeId)
      ?.ingredients.filter(({ product }) => product.id === productId)
      .map(({ quantity, unit }) => format(quantity, unit))
      .filter(Boolean)
      .join(' + ');
  return meals.map(({ id, name, date, recipe_id }) => {
    const day = formatRelativeDay(date, today, t);
    // The name of a deleted recipe stays, but there is nothing to open.
    if (recipe_id === null) return <Fact key={id} label={name}>{day}</Fact>;
    return (
      <ListRow
        key={id}
        isInSheet
        name={name}
        detail={day}
        amount={amountIn(recipe_id)}
        trailing={chevron}
        onPress={() => void open(`/recipe/${recipe_id}`)}
      />
    );
  });
}

export const Fact = ({ label, explanation, children }: { label: string; explanation?: string; children: ReactNode }) => (
  <SettingRow label={label} explanation={explanation}>
    <Text color="textMuted">{children}</Text>
  </SettingRow>
);

/** To the product itself, whose settings work everywhere. */
export function ProductLink({ id }: { id: number | null }) {
  const { t } = useTranslation('list');
  const open = useOpenScreen();
  // Something new written without a connection becomes a product once the server hears about it.
  if (id === null) return null;
  return (
    <ListRow isInSheet name={t('product')} detail={t('product_everywhere')} trailing={chevron} onPress={() => void open(`/product/${id}`)} />
  );
}

function useOpenScreen() {
  const router = useRouter();
  const { dismissAll } = useSheets();
  return async (path: `/recipe/${number}` | `/product/${number}`) => {
    await dismissAll();
    router.push(path);
  };
}
