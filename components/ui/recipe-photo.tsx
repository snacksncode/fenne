import { onlineManager } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { CookingPot } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { type ImageStyle, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { recipePhoto, type RecipeDTO } from '@/data/recipes';
import { createStyles, useColors } from '@/hooks/use-styles';
import { useReadyPhoto } from '@/lib/ready-photos';

type Props = {
  recipe: Pick<RecipeDTO, 'id' | 'photo_id'>;
  size?: 'thumbnail' | 'card' | 'full';
  local?: string | null;
  onLost?: () => void;
  style?: StyleProp<ImageStyle>;
};

export function RecipePhoto({ recipe, size = 'thumbnail', local, onLost, style }: Props) {
  const c = useColors();
  const styles = useStyles();
  const [lost, lose] = useLost<string>();
  const thumbnail = recipePhoto(recipe, 'thumbnail');
  const isLarge = size !== 'thumbnail';
  const ready = useReadyPhoto(isLarge && !local ? recipe : null);
  const sources = local ? [{ uri: local }] : isLarge ? [recipePhoto(recipe, 'full'), ready ? null : thumbnail] : [thumbnail];
  const left = sources.filter((source) => source !== null).filter(({ uri }) => !lost.includes(uri));
  const source = left[0];
  if (ready && size === 'card') return <Image source={ready} accessible={false} style={[styles.photo, style]} />;
  if (!source && !ready && (!isLarge || !sources[0])) return null;
  return (
    <View style={[styles.photo, style as StyleProp<ViewStyle>]}>
      {ready ? <Image source={ready} accessible={false} style={StyleSheet.absoluteFill} /> : isLarge && !local && <CookingPot size={32} color={c.onPhotoEmpty} strokeWidth={1.8} />}
      <Image
        source={source}
        placeholder={isLarge && !local && !ready ? thumbnail : undefined}
        placeholderContentFit="cover"
        contentFit="cover"
        cachePolicy="memory-disk"
        recyclingKey={source?.uri}
        accessible={false}
        onError={() => {
          if (!source) return;
          lose(source.uri);
          if (left.length === 1 && !ready) onLost?.();
        }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

export function useHasPhoto(recipe?: Pick<RecipeDTO, 'photo_id'>) {
  const [lost, lose] = useLost<number | null>();
  const photo = recipe?.photo_id ?? null;
  return { hasPhoto: photo !== null && !lost.includes(photo), onLost: () => lose(photo) };
}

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

const useStyles = createStyles((colors) => ({ photo: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous', backgroundColor: colors.photoEmpty } }));
