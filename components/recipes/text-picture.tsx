import { Image, type ImageSource } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLost } from '@/components/ui/recipe-photo';
import { useColors } from '@/hooks/use-styles';
import type { PictureSize } from '@/lib/recipe-text';

type Props = {
  source: ImageSource & { uri: string };
  size?: PictureSize;
  onLost?: () => void;
  /** What lies on it. */
  children?: ReactNode;
};

/** A picture between the paragraphs of a recipe, as wide as they are. Its place is known before it loads, so nothing moves. One that cannot be loaded leaves no place. */
export function TextPicture({ source, size = { width: 3, height: 2 }, onLost, children }: Props) {
  const c = useColors();
  const [lost, lose] = useLost<string>();
  if (lost.includes(source.uri)) return null;
  return (
    <View>
      <Image
        source={source}
        contentFit="cover"
        cachePolicy="memory-disk"
        accessible={false}
        onError={() => {
          lose(source.uri);
          onLost?.();
        }}
        style={[s.picture, { backgroundColor: c.photoEmpty, aspectRatio: Math.max(TALLEST, size.width / size.height) }]}
      />
      {children}
    </View>
  );
}

/** A higher one would take the whole screen, so its ends are cut off. */
const TALLEST = 0.9;
const s = StyleSheet.create({ picture: { width: '100%', borderRadius: 20, borderCurve: 'continuous' } });
