import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { BLANK } from '@/components/recipes/edited-recipe';
import { RecipeForm } from '@/components/recipes/recipe-form';
import type { MealCategory } from '@/data/recipes';
import { firstPhotoFile, firstRecipe, loadFirstPhoto } from '@/lib/first-recipe';
import { usePutDish } from '@/hooks/use-put-dish';
import { useColors } from '@/hooks/use-styles';
import { lastImported } from '@/lib/recipe-draft';

type Params = { name?: string; imported?: string; first?: string; date?: string; category?: MealCategory; replace?: string };

export default function NewRecipeScreen() {
  const { name, imported, first, date, category, replace } = useLocalSearchParams<Params>();
  const [read] = useState(() => (imported ? lastImported() : undefined));
  if (date && category) return <FormForDay name={name ?? ''} date={date} category={category} replace={replace} />;
  return first ? <FirstForm /> : <RecipeForm name={name} imported={read} />;
}

function FormForDay({ name, date, category, replace }: { name: string; date: string; category: MealCategory; replace?: string }) {
  const { put } = usePutDish(date, replace);
  return <RecipeForm start={{ ...BLANK, name, meal_types: [category] }} onPlan={(recipe) => put({ ...recipe, category }, '/add-meal')} />;
}

function FirstForm() {
  const { t } = useTranslation('recipes');
  const { page } = useColors();
  const [photo, setPhoto] = useState(firstPhotoFile);
  useEffect(() => void loadFirstPhoto().then(() => setPhoto(firstPhotoFile())), []);
  if (photo === undefined) return <View style={{ flex: 1, backgroundColor: page }} />;
  return <RecipeForm start={firstRecipe(t, photo ?? undefined)} />;
}
