import { Image } from 'expo-image';
import { type ImageStyle, StyleSheet } from 'react-native';
import type { MealCategory } from '@/data/recipes';
import { useMealColors } from '@/hooks/use-styles';

/** The symbols of `mealIcons`, white on nothing. `expo-image` reads each of them once, away from the main thread, for all the cards. The `Image` of React Native would do it anew for every card, while the screen waits. */
const pictures: Record<MealCategory, number> = {
  breakfast: require('@/assets/images/patterns/breakfast.png'),
  lunch: require('@/assets/images/patterns/lunch.png'),
  dinner: require('@/assets/images/patterns/dinner.png'),
  snack: require('@/assets/images/patterns/snack.png'),
  baking: require('@/assets/images/patterns/baking.png'),
};

/** Behind the words of a card that belongs to one time of the day and has no photo. */
export function Pattern({ category, opacity }: { category: MealCategory; /** Another strength of it. */ opacity?: number }) {
  const { onTile, pattern } = useMealColors()[category];
  return <Picture category={category} color={onTile} style={{ opacity: opacity ?? pattern }} />;
}

/** From the memory it is drawn in the same frame as its card. From the disk, where `expo-image` keeps it by default, always later. */
const Picture = ({ category, color, style }: { category: MealCategory; color: string; style?: ImageStyle }) => (
  <Image accessible={false} source={pictures[category]} tintColor={color} contentFit="cover" cachePolicy="memory-disk" allowDownscaling={false} style={[s.pattern, style]} />
);

/** Unseen, only so that they are in the memory. */
export const ReadyPatterns = () => (Object.keys(pictures) as MealCategory[]).map((category) => <Picture key={category} category={category} color="white" />);

const s = StyleSheet.create({
  // A third of the picture, so that it is sharp on every phone, or more on a very large card.
  pattern: { position: 'absolute', left: 0, top: 0, width: 460, height: 240, minWidth: '100%', minHeight: '100%' },
});
