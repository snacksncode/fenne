import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Highlighted } from '@/components/recipes/highlighted';
import { createStyles } from '@/hooks/use-styles';

/** The side of a photo in a row. */
export const ROW_PHOTO = 52;

type Props = {
  name: string;
  /** What was typed, to stand out in the name. */
  query: string;
  /** The second line. */
  children?: ReactNode;
  photo?: ReactNode;
  /** After the photo, e.g. a plus. */
  trailing?: ReactNode;
};

/** The content of a row with a recipe: texts from the left and its photo on the right, always equally high. */
export function RecipeRow({ name, query, children, photo, trailing }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Highlighted variant="name" numberOfLines={1} query={query}>
          {name}
        </Highlighted>
        {children}
      </View>
      {photo}
      {trailing}
    </View>
  );
}

const useStyles = createStyles(() => ({
  row: { flex: 1, minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12 },
  texts: { flex: 1, gap: 2 },
}));
