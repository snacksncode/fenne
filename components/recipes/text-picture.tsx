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
  children?: ReactNode;
};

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

const TALLEST = 0.9;
const s = StyleSheet.create({ picture: { width: '100%', borderRadius: 20, borderCurve: 'continuous' } });
