import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { createStyles, useColors } from '@/hooks/use-styles';

type Props = {
  symbol: IconName;
  size?: number;
};

/** The symbol of what has failed, on a quiet tile like the ones of the aisles. */
export function EmptyTile({ symbol, size = TILE }: Props) {
  const colors = useColors();
  return (
    <Tile size={size} color={colors.tile}>
      <SystemIcon of={symbol} isFixed size={size * SYMBOL} color="onTile" strokeWidth={2.2} />
    </Tile>
  );
}

/** The same tile when everything is done: green, with a tick in the corner. */
export function DoneTile({ symbol }: { symbol: IconName }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View>
      <Tile size={TILE} color={colors.tileDone}>
        <SystemIcon of={symbol} isFixed size={TILE * SYMBOL} color="onTileDone" strokeWidth={2.2} />
      </Tile>
      <View style={styles.badge}>
        <SystemIcon of="check" isFixed size={17} color="onDone" strokeWidth={3.2} />
      </View>
    </View>
  );
}

function Tile({ size, color, children }: { size: number; color: string; children: ReactNode }) {
  return <View style={{ width: size, height: size, borderRadius: size * 0.3, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: color }}>{children}</View>;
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
    backgroundColor: colors.done,
  },
}));
