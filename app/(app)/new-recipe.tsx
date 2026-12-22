import { useLocalSearchParams } from 'expo-router';
import { RecipeForm } from '@/components/recipes/recipe-form';

export default function NewRecipeScreen() {
  const { name, imported } = useLocalSearchParams<{ name?: string; imported?: string }>();
  return <RecipeForm key={imported} name={name} />;
}
