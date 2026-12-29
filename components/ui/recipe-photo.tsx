import { onlineManager } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import type { ImageStyle, StyleProp } from 'react-native';
import { recipePhoto, type RecipeDTO } from '@/data/recipes';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  recipe: Pick<RecipeDTO, 'id' | 'photo_id'>;
  /** `full` for a photo as wide as the screen. It shows the thumbnail until it loads, or when it does not. */
  size?: 'thumbnail' | 'full';
  /** A picture on the phone that is being sent. */
  local?: string | null;
  /** For `full`: nothing could be loaded. What is around it depends on the photo, so it is up to the parent to remove it. */
  onLost?: () => void;
  /** Its width, height and radius. */
  style?: StyleProp<ImageStyle>;
};

/** The photo of a dish, cut to the given shape. Without a photo there is nothing, not even a frame. */
export function RecipePhoto({ recipe, size = 'thumbnail', local, onLost, style }: Props) {
  const styles = useStyles();
  const [lost, lose] = useLost<string>();
  const thumbnail = recipePhoto(recipe, 'thumbnail');
  const sources = local ? [{ uri: local }] : size === 'full' ? [recipePhoto(recipe, 'full'), thumbnail] : [thumbnail];
  const left = sources.filter((source) => source !== null).filter(({ uri }) => !lost.includes(uri));
  const source = left[0];
  if (!source && (size === 'thumbnail' || !sources[0])) return null;
  return (
    <Image
      source={source}
      placeholder={size === 'full' && !local ? thumbnail : undefined}
      placeholderContentFit="cover"
      contentFit="cover"
      transition={200}
      recyclingKey={source?.uri}
      // The name of the dish is always next to it.
      accessible={false}
      onError={() => {
        if (!source) return;
        lose(source.uri);
        if (left.length === 1) onLost?.();
      }}
      style={[styles.photo, style]}
    />
  );
}

/** Whether a recipe has a photo that can be shown. `onLost` is for its `RecipePhoto`. */
export function useHasPhoto(recipe?: Pick<RecipeDTO, 'photo_id'>) {
  const [lost, lose] = useLost<number | null>();
  const photo = recipe?.photo_id ?? null;
  return { hasPhoto: photo !== null && !lost.includes(photo), onLost: () => lose(photo) };
}

/** Photos that could not be loaded. With the connection back, they get another chance. */
export function useLost<Id>() {
  const [lost, setLost] = useState<Id[]>([]);
  const hasLost = lost.length > 0;
  useEffect(() => {
    if (!hasLost) return;
    return onlineManager.subscribe((isOnline) => {
      if (isOnline) setLost([]);
    });
  }, [hasLost]);
  return [lost, (id: Id) => setLost((others) => [...others, id])] as const;
}

const useStyles = createStyles((colors) => ({ photo: { borderCurve: 'continuous', backgroundColor: colors.photoEmpty } }));
