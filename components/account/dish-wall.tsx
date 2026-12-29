import { Image } from 'expo-image';
import { Apple, Beef, CakeSlice, Carrot, Coffee, Fish, Milk, Soup, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useAisleColors, useColors } from '@/hooks/use-styles';

/** CC0, from stocksnap.io. */
const dishes = {
  bolognese: require('@/assets/images/dishes/bolognese.jpg'),
  burger: require('@/assets/images/dishes/burger.jpg'),
  curry: require('@/assets/images/dishes/curry.jpg'),
  pancakes: require('@/assets/images/dishes/pancakes.jpg'),
  pasta: require('@/assets/images/dishes/pasta.jpg'),
  'pumpkin-soup': require('@/assets/images/dishes/pumpkin-soup.jpg'),
  salad: require('@/assets/images/dishes/salad.jpg'),
  salmon: require('@/assets/images/dishes/salmon.jpg'),
  tacos: require('@/assets/images/dishes/tacos.jpg'),
  toast: require('@/assets/images/dishes/toast.jpg'),
};

const GAP = 10;
const TILT = 8;
const SLOPE = Math.tan((TILT * Math.PI) / 180);

/** A photo, or the symbol of an aisle in its colors. */
type Cell = keyof typeof dishes | [LucideIcon, string];

/** From the bottom. The lowest row is only photos, the last ones reach beyond the screen. */
const columns: Cell[][] = [
  ['pancakes', 'curry', [Milk, 'nabial-i-jajka'], [Fish, 'ryby'], 'salad'],
  ['bolognese', [Apple, 'warzywa-i-owoce'], 'pumpkin-soup', 'toast', [Soup, 'suche-i-puszki']],
  ['burger', 'tacos', [CakeSlice, 'do-pieczenia'], 'pasta', [Carrot, 'przyprawy']],
  ['salad', [Beef, 'mieso'], 'salmon', [Coffee, 'napoje'], 'curry'],
];

function AisleCell({ Icon, aisle, side }: { Icon: LucideIcon; aisle: string; side: number }) {
  const { tile, onTile } = useAisleColors(aisle);
  return (
    <View style={[s.cell, { height: side * 0.78, backgroundColor: tile }]}>
      <Icon size={34} color={onTile} strokeWidth={2} />
    </View>
  );
}

function Column({ cells, side, index }: { cells: Cell[]; side: number; index: number }) {
  // The tilt lifts the columns on the right, this puts the lower edges of all of them back on one level.
  const level = (index - (columns.length - 1) / 2) * (side + GAP) * SLOPE;
  return (
    <View style={[s.column, { width: side, transform: [{ translateY: level }] }]}>
      {cells.map((cell, key) =>
        typeof cell === 'string' ? (
          <Image key={key} source={dishes[cell]} contentFit="cover" style={[s.cell, { height: side * 1.25 }]} />
        ) : (
          <AisleCell key={key} Icon={cell[0]} aisle={cell[1]} side={side} />
        )
      )}
    </View>
  );
}

/** Dishes from the top of the screen down to one level line of whole tiles. Takes all the free height. */
export function DishWall() {
  const { width } = useWindowDimensions();
  const side = Math.round(width * 0.33);
  const wallWidth = side * columns.length + GAP * (columns.length - 1);
  return (
    <View style={s.window} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[s.wall, { width: wallWidth, left: (width - wallWidth) / 2 + 12 }]}>
        {columns.map((cells, index) => <Column key={index} cells={cells} side={side} index={index} />)}
      </View>
    </View>
  );
}

/** The fox and the name in one line. The dark outline of the fox goes a little beyond the letters, its face is as tall as they are. */
export function FenneName() {
  const c = useColors();
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="Fenne" style={s.mark}>
      <Image source={require('@/assets/images/fox.png')} contentFit="contain" style={s.fox} />
      <Text allowFontScaling={false} style={[s.name, { color: c.onSurface }]}>Fenne</Text>
    </View>
  );
}

const s = StyleSheet.create({
  window: { flex: 1, overflow: 'hidden' },
  wall: { position: 'absolute', bottom: 26, flexDirection: 'row', alignItems: 'flex-end', gap: GAP, transformOrigin: '50% 100%', transform: [{ rotate: `-${TILT}deg` }] },
  column: { flexDirection: 'column-reverse', gap: GAP },
  cell: { width: '100%', borderRadius: 30, borderCurve: 'continuous', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  mark: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  fox: { width: 62, height: 54, marginLeft: -3, transform: [{ translateY: 1 }] },
  // The only place with letters this large.
  name: { fontFamily: 'Satoshi-Black', fontSize: 64, lineHeight: 80, letterSpacing: -2 },
});
