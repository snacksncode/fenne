import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Highlighted } from '@/components/recipes/highlighted';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { Text } from '@/components/ui/text';
import type { RecipeDTO } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  name: string;
  detail?: string;
  recipe?: RecipeDTO;
  isMuted?: boolean;
  /** What was typed, to stand out in the name. */
  query?: string;
  /** In the place of the photo. */
  icon?: ReactNode;
};

/** A dish, the same everywhere. Every one has the same height, with a photo or without, and only large text makes it higher. */
export function DishRow({ name, detail, recipe, isMuted, query = '', icon }: Props) {
  const styles = useStyles();
  const isLargeText = useLargeText();
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Highlighted variant="name" color={isMuted ? 'textMuted' : 'text'} numberOfLines={isLargeText ? undefined : 2} query={query}>
          {name}
        </Highlighted>
        {!!detail && (
          <Text variant="detail" color="textMuted" numberOfLines={1}>
            {detail}
          </Text>
        )}
      </View>
      {/* Large text needs the whole width. */}
      {recipe && !isLargeText ? <RecipePhoto recipe={recipe} style={styles.photo} /> : icon && <View style={styles.icon}>{icon}</View>}
    </View>
  );
}

const useStyles = createStyles(() => ({
  row: { flex: 1, minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12 },
  texts: { flex: 1, gap: 1 },
  photo: { width: 64, height: 64, borderRadius: 18 },
  icon: { width: 64, alignItems: 'center' },
}));
