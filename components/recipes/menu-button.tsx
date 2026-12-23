import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { StyleProp, ViewStyle } from 'react-native';
import { Button } from '@/components/native/button';
import type { MealDTO } from '@/data/meals';
import type { RecipeDTO } from '@/data/recipes';
import { haptics } from '@/lib/haptics';
import { useSheets } from '@/lib/sheet-context';

/** How long it says that the recipe has just been added. */
const SHOWN = 2000;

type Props = {
  /** Missing while it is being fetched. */
  recipe?: RecipeDTO;
  /** The recipe's place in the Menu, when it was opened from there. */
  meal?: MealDTO;
  variant: 'glass' | 'main';
  style?: StyleProp<ViewStyle>;
};

/** Puts the recipe in the Menu and says for a moment that it is there, so that nobody adds it twice. */
export function MenuButton({ recipe, meal, variant, style }: Props) {
  const { t } = useTranslation('recipes');
  const { present } = useSheets();
  const [isAdded, setIsAdded] = useState(false);
  useEffect(() => {
    if (!isAdded) return;
    const timer = setTimeout(() => setIsAdded(false), SHOWN);
    return () => clearTimeout(timer);
  }, [isAdded]);

  const plan = async () => {
    if (!recipe || !(await present('recipe-plan', { data: { recipe } }))) return;
    haptics.check();
    setIsAdded(true);
  };
  if (meal) {
    return <Button variant={variant} title={t('change_in_menu')} style={style} onPress={() => void present('meal', { data: { meal } })} />;
  }
  return (
    <Button
      variant={variant}
      symbol={isAdded ? 'check' : undefined}
      title={t(isAdded ? 'in_menu' : 'to_menu')}
      isDisabled={!recipe}
      style={style}
      onPress={() => void plan()}
    />
  );
}
