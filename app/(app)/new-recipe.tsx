import { useLocalSearchParams } from 'expo-router';
import { RecipeForm } from '@/components/recipes/recipe-form';

export default function NewRecipeScreen() {
  const { name } = useLocalSearchParams<{ name?: string }>();
  return <RecipeForm name={name} />;
}
