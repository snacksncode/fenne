import { LayoutDashboard, type LucideIcon, Rows3 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { TopButton } from '@/components/ui/bars';
import { Dropdown } from '@/components/ui/dropdown';
import { chooseRecipeLayout, type RecipeLayout, useRecipeLayout } from '@/lib/recipe-layout';

const LAYOUTS: { value: RecipeLayout; Icon: LucideIcon }[] = [
  { value: 'tiles', Icon: LayoutDashboard },
  { value: 'list', Icon: Rows3 },
];

/** Shows how the recipes are laid out now, and opens a menu with all the ways. */
export function LayoutButton() {
  const { t } = useTranslation('recipes');
  const chosen = useRecipeLayout();
  const Icon = chosen === 'tiles' ? LayoutDashboard : Rows3;
  return (
    <Dropdown options={LAYOUTS.map(({ value, Icon }) => ({ name: t(`layouts.${value}`), Icon, isChosen: value === chosen, onPress: () => chooseRecipeLayout(value) }))}>
      {(open) => <TopButton label={`${t('layout')}, ${t(`layouts.${chosen}`)}`} Icon={Icon} onPress={open} />}
    </Dropdown>
  );
}
