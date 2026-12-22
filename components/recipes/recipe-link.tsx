import { Link, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useRemoveRecipe } from '@/components/recipes/use-remove-recipe';
import { Touchable } from '@/components/ui/touchable';
import type { RecipeDTO } from '@/data/recipes';
import { useSheets } from '@/lib/sheet-context';

type Props = { recipe: RecipeDTO; style?: StyleProp<ViewStyle>; children: ReactNode };

/** Opens a recipe. On iOS, holding it gives the most common actions, which are also on the recipe's screen. */
export function RecipeLink({ recipe, style, children }: Props) {
  const { t } = useTranslation('recipes');
  const router = useRouter();
  const { present } = useSheets();
  const remove = useRemoveRecipe();
  const { id } = recipe;
  return (
    <Link href={{ pathname: '/recipe/[id]', params: { id } }} asChild>
      <Link.Trigger>
        {/* The link adds the opening by itself. */}
        <Touchable onPress={() => {}} style={StyleSheet.flatten(style)}>
          {children}
        </Touchable>
      </Link.Trigger>
      <Link.Menu>
        <Link.MenuAction icon="calendar.badge.plus" onPress={() => void present('recipe-plan', { data: { recipe } })}>
          {t('to_menu')}
        </Link.MenuAction>
        <Link.MenuAction icon="pencil" onPress={() => router.push({ pathname: '/edit-recipe/[id]', params: { id } })}>
          {t('change')}
        </Link.MenuAction>
        <Link.MenuAction icon="trash" destructive onPress={() => void remove(recipe)}>
          {t('remove')}
        </Link.MenuAction>
      </Link.Menu>
    </Link>
  );
}
