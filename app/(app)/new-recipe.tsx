import { useLocalSearchParams } from 'expo-router';
import { RecipeEditor } from '@/components/recipes/recipe-editor';

export default function NewRecipeScreen() {
  const { name } = useLocalSearchParams<{ name?: string }>();
  return <RecipeEditor name={name} />;
}
