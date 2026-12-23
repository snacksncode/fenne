import { useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { Mark } from '@/components/native/mark';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { pop } from '@/constants/motion';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  symbol: IconName;
  /** `new` when there is nothing yet, `quiet` when nothing fits, is gone or has failed. */
  tone: 'new' | 'quiet';
  size?: number;
};

/** The symbol of a screen that has nothing to show, on a large tile like the ones of the aisles. */
export function EmptyTile({ symbol, tone, size = TILE }: Props) {
  const colors = useColors();
  const [background, color] = tone === 'new' ? (['newTile', 'newSymbol'] as const) : (['quietTile', 'quietSymbol'] as const);
  return (
    <Mark size={size} background={colors[background]}>
      <SystemIcon of={symbol} isFixed size={size * SYMBOL} color={color} strokeWidth={2.2} />
    </Mark>
  );
}

/** The same tile when everything is done: green, with a tick in the corner that springs out once it is seen. */
export function DoneTile({ symbol }: { symbol: IconName }) {
  const styles = useStyles();
  const colors = useColors();
  const isSeen = useIsFocused();
  const isPlayed = useRef(false);
  const tile = useSharedValue(0.8);
  const tick = useSharedValue(0);
  useEffect(() => {
    if (!isSeen || isPlayed.current) return;
    isPlayed.current = true;
    // Without motion they are simply there.
    tile.set(withSpring(1, pop));
    tick.set(withDelay(120, withSpring(1, pop)));
    haptics.check();
  }, [isSeen, tile, tick]);
  const tileStyle = useAnimatedStyle(() => ({ transform: [{ scale: tile.get() }] }));
  const tickStyle = useAnimatedStyle(() => ({ transform: [{ scale: tick.get() }] }));
  return (
    <View>
      <Animated.View style={tileStyle}>
        <Mark size={TILE} background={colors.doneTile}>
          <SystemIcon of={symbol} isFixed size={TILE * SYMBOL} color="good" strokeWidth={2.2} />
        </Mark>
      </Animated.View>
      <Animated.View style={[styles.badge, tickStyle]}>
        <SystemIcon of="check" isFixed size={17} color="page" strokeWidth={3.2} />
      </Animated.View>
    </View>
  );
}

const TILE = 76;
/** Of the tile. */
const SYMBOL = 0.53;
const BADGE = 34;
const useStyles = createStyles((colors) => ({
  badge: {
    position: 'absolute',
    right: -10,
    bottom: -10,
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    // Cut out of the tile.
    borderWidth: 4,
    borderColor: colors.page,
    backgroundColor: colors.good,
  },
}));
