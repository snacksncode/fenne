import { Image } from 'expo-image';
import { type ImageStyle, StyleSheet } from 'react-native';
import type { MealCategory } from '@/data/recipes';
import { useMealColors } from '@/hooks/use-styles';

const pictures: Record<MealCategory, number> = {
  breakfast: require('@/assets/images/patterns/breakfast.png'),
  lunch: require('@/assets/images/patterns/lunch.png'),
  dinner: require('@/assets/images/patterns/dinner.png'),
  snack: require('@/assets/images/patterns/snack.png'),
  baking: require('@/assets/images/patterns/baking.png'),
};

export function Pattern({ category, opacity }: { category: MealCategory; opacity?: number }) {
  const { onTile, pattern } = useMealColors()[category];
  return <Picture category={category} color={onTile} style={{ opacity: opacity ?? pattern }} />;
}

const Picture = ({ category, color, style }: { category: MealCategory; color: string; style?: ImageStyle }) => (
  <Image accessible={false} source={pictures[category]} tintColor={color} contentFit="cover" cachePolicy="memory-disk" allowDownscaling={false} style={[s.pattern, style]} />
);

export const ReadyPatterns = () => (Object.keys(pictures) as MealCategory[]).map((category) => <Picture key={category} category={category} color="white" />);

const s = StyleSheet.create({
  pattern: { position: 'absolute', left: 0, top: 0, width: 460, height: 240, minWidth: '100%', minHeight: '100%' },
});
