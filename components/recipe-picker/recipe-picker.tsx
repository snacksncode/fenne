import { Lightbulb, Search, Utensils } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { PickMark } from '@/components/ui/pick-mark';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { createStyles } from '@/hooks/use-styles';

export type RecipeChoice = {
  id: number;
  name: string;
  /** e.g. "ostatnio 3 tygodnie temu" */
  detail?: string;
  /** The one that Fenne suggests. */
  isIdea?: boolean;
  /** Its photo. */
  picture?: ReactNode;
};

type Props = {
  query: string;
  onQueryChange: (query: string) => void;
  placeholder: string;
  /** Already found and sorted. */
  recipes: RecipeChoice[];
  onPick: (recipe: RecipeChoice) => void;
  /** Offers what was typed as a meal without a recipe, e.g. "pizza u mamy". */
  onPickText?: (name: string) => void;
};

/** The content of a tall sheet: a field and recipes. */
export function RecipePicker({ query, onQueryChange, placeholder, recipes, onPick, onPickText }: Props) {
  const { t } = useTranslation(['common', 'recipes']);
  const styles = useStyles();
  const name = query.trim();
  return (
    <View>
      <TextField
        icon={Search}
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        value={query}
        onChangeText={onQueryChange}
        returnKeyType="search"
        autoCorrect={false}
        clearButtonMode="while-editing"
        style={styles.field}
      />
      {recipes.map((recipe) => (
        <ListRow
          key={recipe.id}
          isInSheet
          name={recipe.name}
          detail={
            <>
              {recipe.isIdea && (
                <View style={styles.idea}>
                  <Icon of={Lightbulb} size={16} color="textMuted" />
                  <Text variant="label" color="textMuted">
                    {t('recipes:idea')}
                  </Text>
                </View>
              )}
              {recipe.detail && (
                <Text variant="detail" color="textMuted">
                  {recipe.detail}
                </Text>
              )}
            </>
          }
          leading={recipe.picture}
          trailing={<PickMark />}
          onPress={() => onPick(recipe)}
        />
      ))}
      {!!name && onPickText && (
        <ListRow
          isInSheet
          name={t('quoted', { name })}
          leading={<Icon of={Utensils} color="textMuted" />}
          trailing={<PickMark />}
          onPress={() => onPickText(name)}
        />
      )}
    </View>
  );
}

const useStyles = createStyles(() => ({
  field: { marginTop: 2, marginBottom: 8 },
  idea: { flexDirection: 'row', alignItems: 'center', gap: 5 },
}));
