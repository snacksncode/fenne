import { Image } from 'expo-image';
import { useState } from 'react';
import { type ImageStyle, type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { signPattern } from '@/constants/colors';
import { useAislePalettes, useColors } from '@/hooks/use-styles';
import { dishColor, dishOutline, tintOf } from '@/lib/dish-color';
import { colorAisleOf, type Sign } from '@/lib/dish-signs';

/** One sign in all its places, white on nothing, to be repeated on all sides. The pictures are shared by all the cards, while drawings would be made anew for each of them. Made by `docs/v2/szkice/przepisy-zdjecia/kit/kafelki.sh`. */
const patterns: Record<Sign, number> = {
  drumstick: require('@/assets/images/signs/pattern/drumstick.png'),
  bacon: require('@/assets/images/signs/pattern/bacon.png'),
  sausage: require('@/assets/images/signs/pattern/sausage.png'),
  ham: require('@/assets/images/signs/pattern/ham.png'),
  beef: require('@/assets/images/signs/pattern/beef.png'),
  fish: require('@/assets/images/signs/pattern/fish.png'),
  shrimp: require('@/assets/images/signs/pattern/shrimp.png'),
  pasta: require('@/assets/images/signs/pattern/pasta.png'),
  rice: require('@/assets/images/signs/pattern/rice.png'),
  potato: require('@/assets/images/signs/pattern/potato.png'),
  dumpling: require('@/assets/images/signs/pattern/dumpling.png'),
  pizza: require('@/assets/images/signs/pattern/pizza.png'),
  baguette: require('@/assets/images/signs/pattern/baguette.png'),
  toast: require('@/assets/images/signs/pattern/toast.png'),
  taco: require('@/assets/images/signs/pattern/taco.png'),
  croissant: require('@/assets/images/signs/pattern/croissant.png'),
  egg: require('@/assets/images/signs/pattern/egg.png'),
  cheese: require('@/assets/images/signs/pattern/cheese.png'),
  bean: require('@/assets/images/signs/pattern/bean.png'),
  wheat: require('@/assets/images/signs/pattern/wheat.png'),
  nut: require('@/assets/images/signs/pattern/nut.png'),
  jar: require('@/assets/images/signs/pattern/jar.png'),
  flower: require('@/assets/images/signs/pattern/flower.png'),
  avocado: require('@/assets/images/signs/pattern/avocado.png'),
  broccoli: require('@/assets/images/signs/pattern/broccoli.png'),
  carrot: require('@/assets/images/signs/pattern/carrot.png'),
  corn: require('@/assets/images/signs/pattern/corn.png'),
  cucumber: require('@/assets/images/signs/pattern/cucumber.png'),
  'leafy-green': require('@/assets/images/signs/pattern/leafy-green.png'),
  mushroom: require('@/assets/images/signs/pattern/mushroom.png'),
  pepper: require('@/assets/images/signs/pattern/pepper.png'),
  tomato: require('@/assets/images/signs/pattern/tomato.png'),
  apple: require('@/assets/images/signs/pattern/apple.png'),
  banana: require('@/assets/images/signs/pattern/banana.png'),
  cherry: require('@/assets/images/signs/pattern/cherry.png'),
  grape: require('@/assets/images/signs/pattern/grape.png'),
  milk: require('@/assets/images/signs/pattern/milk.png'),
  dough: require('@/assets/images/signs/pattern/dough.png'),
  leaf: require('@/assets/images/signs/pattern/leaf.png'),
  citrus: require('@/assets/images/signs/pattern/citrus.png'),
  chili: require('@/assets/images/signs/pattern/chili.png'),
};
const pictures: Record<Sign, number> = {
  drumstick: require('@/assets/images/signs/one/drumstick.png'),
  bacon: require('@/assets/images/signs/one/bacon.png'),
  sausage: require('@/assets/images/signs/one/sausage.png'),
  ham: require('@/assets/images/signs/one/ham.png'),
  beef: require('@/assets/images/signs/one/beef.png'),
  fish: require('@/assets/images/signs/one/fish.png'),
  shrimp: require('@/assets/images/signs/one/shrimp.png'),
  pasta: require('@/assets/images/signs/one/pasta.png'),
  rice: require('@/assets/images/signs/one/rice.png'),
  potato: require('@/assets/images/signs/one/potato.png'),
  dumpling: require('@/assets/images/signs/one/dumpling.png'),
  pizza: require('@/assets/images/signs/one/pizza.png'),
  baguette: require('@/assets/images/signs/one/baguette.png'),
  toast: require('@/assets/images/signs/one/toast.png'),
  taco: require('@/assets/images/signs/one/taco.png'),
  croissant: require('@/assets/images/signs/one/croissant.png'),
  egg: require('@/assets/images/signs/one/egg.png'),
  cheese: require('@/assets/images/signs/one/cheese.png'),
  bean: require('@/assets/images/signs/one/bean.png'),
  wheat: require('@/assets/images/signs/one/wheat.png'),
  nut: require('@/assets/images/signs/one/nut.png'),
  jar: require('@/assets/images/signs/one/jar.png'),
  flower: require('@/assets/images/signs/one/flower.png'),
  avocado: require('@/assets/images/signs/one/avocado.png'),
  broccoli: require('@/assets/images/signs/one/broccoli.png'),
  carrot: require('@/assets/images/signs/one/carrot.png'),
  corn: require('@/assets/images/signs/one/corn.png'),
  cucumber: require('@/assets/images/signs/one/cucumber.png'),
  'leafy-green': require('@/assets/images/signs/one/leafy-green.png'),
  mushroom: require('@/assets/images/signs/one/mushroom.png'),
  pepper: require('@/assets/images/signs/one/pepper.png'),
  tomato: require('@/assets/images/signs/one/tomato.png'),
  apple: require('@/assets/images/signs/one/apple.png'),
  banana: require('@/assets/images/signs/one/banana.png'),
  cherry: require('@/assets/images/signs/one/cherry.png'),
  grape: require('@/assets/images/signs/one/grape.png'),
  milk: require('@/assets/images/signs/one/milk.png'),
  dough: require('@/assets/images/signs/one/dough.png'),
  leaf: require('@/assets/images/signs/one/leaf.png'),
  citrus: require('@/assets/images/signs/one/citrus.png'),
  chili: require('@/assets/images/signs/one/chili.png'),
};

/** From one sign to the next in a row, and how many rows of them there are before the same one again. */
const STEP = 40;
const TURNS = [0, 1, 2];

/** Of a sign and of the tile under it. */
export function useSignColors() {
  const aisles = useAislePalettes();
  return (sign: Sign) => aisles[colorAisleOf(sign)]!;
}

/** What a dish without a photo lies on, and the line around it. */
export function useSignPaper() {
  const c = useColors();
  const colorsOf = useSignColors();
  return (sign: Sign, name: string) => {
    const { tile, onTile } = colorsOf(sign);
    const paper = dishColor(tile, c.card, tintOf(name));
    return { paper, outline: dishOutline(onTile, paper) };
  };
}

/** Of one picture of a pattern. */
const TOP = -14;
const START = -TURNS.length * STEP - 20;
const TILE = { width: 9 * STEP, height: 210 };

/** Behind the words of a card, in place of a photo: the ingredients that say what the dish is, each in its own color. The same few pictures lie side by side, because one that repeats itself is drawn anew for every card and stops the scroll. */
export function SignPattern({ signs, isWide }: { signs: Sign[]; /** Wider than a card in two columns. It would find it out by itself, but only after it has been drawn. */ isWide?: boolean }) {
  const colorsOf = useSignColors();
  const [inRow, setInRow] = useState(isWide ? 2 : 1);
  const [rows, setRows] = useState(1);
  const onLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    setInRow(Math.max(1, Math.ceil((layout.width - START) / TILE.width)));
    setRows(Math.max(1, Math.ceil((layout.height - TOP) / TILE.height)));
  };
  return (
    <View pointerEvents="none" style={s.all} onLayout={onLayout}>
      {TURNS.flatMap((turn) => {
        const sign = signs[turn % signs.length]!;
        const first = START + turn * STEP;
        return Array.from({ length: inRow * rows }, (_, at) => (
          <Tile key={`${turn}:${at}`} sign={sign} color={colorsOf(sign).onTile} style={{ left: first + (at % inRow) * TILE.width, top: TOP + Math.floor(at / inRow) * TILE.height }} />
        ));
      })}
    </View>
  );
}

/** From the memory it is drawn in the same frame as its card. From the disk, where `expo-image` keeps it by default, always later. */
const Tile = ({ sign, color, style }: { sign: Sign; color: string; style?: ImageStyle }) => (
  <Image accessible={false} source={patterns[sign]} tintColor={color} contentFit="fill" cachePolicy="memory-disk" allowDownscaling={false} style={[s.one, style]} />
);

/** Unseen, only so that they are in the memory. It keeps each size apart, so these are as large as the ones on the cards. */
export const ReadySigns = ({ signs }: { signs: Sign[] }) => signs.map((sign) => <Tile key={sign} sign={sign} color="white" />);

/** The most telling ingredient alone, in place of a small photo. */
export function SignPicture({ sign, size }: { sign: Sign; size: number }) {
  return <Image accessible={false} source={pictures[sign]} tintColor={useSignColors()(sign).onTile} cachePolicy="memory-disk" style={{ width: size, height: size }} />;
}

const s = StyleSheet.create({
  all: { ...StyleSheet.absoluteFill, overflow: 'hidden', opacity: signPattern },
  one: { position: 'absolute', ...TILE },
});
