import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { RecipeForm } from '@/components/recipes/recipe-form';
import { firstPhotoFile, firstRecipe, loadFirstPhoto } from '@/lib/first-recipe';
import { useColors } from '@/hooks/use-styles';
import { lastImported } from '@/lib/recipe-draft';

export default function NewRecipeScreen() {
  const { name, imported, first } = useLocalSearchParams<{ name?: string; imported?: string; first?: string }>();
  const [read] = useState(() => (imported ? lastImported() : undefined));
  return first ? <FirstForm /> : <RecipeForm name={name} imported={read} />;
}

/** The recipe to begin with, already written. Only saving it is left. */
function FirstForm() {
  const { t } = useTranslation('recipes');
  const { page } = useColors();
  // Mostly it is there already, from the screen before.
  const [photo, setPhoto] = useState(firstPhotoFile);
  useEffect(() => void loadFirstPhoto().then(() => setPhoto(firstPhotoFile())), []);
  if (photo === undefined) return <View style={{ flex: 1, backgroundColor: page }} />;
  return <RecipeForm start={firstRecipe(t, photo ?? undefined)} />;
}
