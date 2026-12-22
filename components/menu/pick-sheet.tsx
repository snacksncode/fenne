import { Plus, Search } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { capitalize, sortBy } from 'remeda';
import { CategoryChips } from '@/components/menu/category-chips';
import { DishChoice } from '@/components/menu/dish-choice';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { matchingParts, useRecipeSearch } from '@/components/recipes/search';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Sheet } from '@/components/ui/sheet';
import { Pending } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { useLikelyCategory, useSuggestedRecipes } from '@/data/meals';
import { useRecipes, type MealCategory } from '@/data/recipes';
import { formatDay } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** What to eat on a day: a recipe or just a name. */
export function PickSheet({ data: { date, meal } }: SheetProps<'meal-pick'>) {
  const { t, i18n } = useTranslation(['meals', 'common']);
  const styles = useStyles();
  const { dismiss } = useSheets();
  const { add, changeDish } = useMealChanges();
  const likely = useLikelyCategory(date, useToday());
  const [chosen, setChosen] = useState<MealCategory>();
  const category = meal?.category ?? chosen ?? likely;
  // A name written by hand can be corrected.
  const [query, setQuery] = useState(meal && !meal.recipe_id ? meal.name : '');
  const recipes = useRecipes();
  const search = useRecipeSearch(recipes.data ?? []);
  const suggested = useSuggestedRecipes(date, category);

  const isSaving = useRef(false);

  /** Closes only after saving, so that without an answer from the server what was typed stays for another try. */
  const pick = async (name: string, recipe_id: number | null) => {
    if (isSaving.current) return;
    isSaving.current = true;
    const isSaved = await (meal ? changeDish(meal, name, recipe_id) : add(name, { date, category, recipe_id }));
    isSaving.current = false;
    if (isSaved) void dismiss('meal-pick', undefined);
  };

  const place = ({ id }: { id: number }) => suggested?.findIndex((recipe) => recipe.id === id) ?? -1;
  const name = query.trim();
  const found = name
    ? search(query)
    : sortBy(
        search(''),
        ({ recipe }) => (place(recipe) < 0 ? Infinity : place(recipe)),
        [({ recipe }) => recipe.meal_types.includes(category), 'desc']
      );
  // With recipes that only sound similar, what was typed is more likely a meal of its own.
  const isGuess = found.every(({ recipe, ingredients }) => !ingredients.length && !matchingParts(recipe.name, name).some(({ isMatch }) => isMatch));
  const asText = !!name && (
    <DishChoice name={t('common:quoted', { name })} icon={<Icon of={Plus} />} onPick={() => void pick(name, null)} />
  );
  return (
    <Sheet title={capitalize(formatDay(date, i18n.language))} isTall>
      {!meal && <CategoryChips value={category} onChange={setChosen} />}
      <TextField
        autoFocus
        icon={Search}
        accessibilityLabel={t('dish')}
        placeholder={t('dish')}
        value={query}
        onChangeText={setQuery}
        returnKeyType="search"
        autoCorrect={false}
        clearButtonMode="while-editing"
        style={styles.field}
      />
      {isGuess && asText}
      {(suggested || name) &&
        found.map(({ recipe, ingredients }) => (
          <DishChoice
            key={recipe.id}
            name={recipe.name}
            detail={ingredients.join(', ')}
            recipe={recipe}
            query={query}
            onPick={() => void pick(recipe.name, recipe.id)}
          />
        ))}
      {!isGuess && asText}
      {!recipes.data && <Pending query={recipes} />}
      <View style={styles.new}>
        <Button variant="link" title={t('new_recipe')} onPress={() => void dismiss('meal-pick', 'new-recipe')} />
      </View>
    </Sheet>
  );
}

const useStyles = createStyles(() => ({
  field: { marginTop: 10, marginBottom: 8 },
  new: { alignItems: 'center', paddingTop: 12 },
}));
