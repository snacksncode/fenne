import { Children, createContext, Fragment, isValidElement, use, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AisleTile } from '@/components/native/aisle-tile';
import { Text } from '@/components/native/text';
import { axis, CARD_RADIUS, GROUP_SPACE, MARGIN } from '@/constants/design';
import { createStyles, SurfaceContext } from '@/hooks/use-styles';

/** From the edge of the screen to everything that is not glass. */
export const INSET = MARGIN;
export const CELL_RADIUS = CARD_RADIUS;

type Place = { isFirst: boolean; isLast: boolean };
/** Where a row is in its group. */
export const PlaceContext = createContext<Place>({ isFirst: true, isLast: true });

type Props = {
  title?: string;
  /** On a card of its own, as always in a sheet. On a screen only for the ingredients. */
  isCard?: boolean;
  /** Rows. */
  children: ReactNode;
};

/** A group of rows. A long list of rows puts each in `Placed` instead. */
export function Section({ title, isCard, children }: Props) {
  const styles = useStyles();
  const rows = flatten(children);
  if (!rows.length) return null;
  return (
    <View style={!title && styles.untitled}>
      {title && <SectionHeader title={title} />}
      {rows.map((row, index) => (
        <Placed key={index} isFirst={index === 0} isLast={index === rows.length - 1} isCard={isCard}>
          {row}
        </Placed>
      ))}
    </View>
  );
}

/** One row of a virtualized list. */
export function Placed({ children, isFirst, isLast, isCard }: Place & { isCard?: boolean; children: ReactNode }) {
  const row = <PlaceContext value={{ isFirst, isLast }}>{children}</PlaceContext>;
  // A card on a screen has the colors of a card in a sheet.
  return isCard ? <SurfaceContext value="sheet">{row}</SurfaceContext> : row;
}

/**
 * Around every row, whatever is in it: the line to the next row or the corners of a card. `lineStart` is where the texts of the row begin.
 */
export function RowFrame({ lineStart = MARGIN, children }: { lineStart?: number; children: ReactNode }) {
  const styles = useStyles();
  const { isFirst, isLast } = use(PlaceContext);
  if (use(SurfaceContext) === 'sheet') {
    return (
      <View style={[styles.card, isFirst && styles.first, isLast && styles.last]}>
        {children}
        {!isLast && <View style={[styles.line, { left: lineStart - (MARGIN - CARD_MARGIN) }]} />}
      </View>
    );
  }
  return (
    <View style={styles.open}>
      {children}
      {!isLast && <View style={[styles.line, { left: lineStart }]} />}
    </View>
  );
}

/** Above a group. With an aisle, also its colorful tile. */
export function SectionHeader({ title, aisle }: { title: string; aisle?: string }) {
  const styles = useStyles();
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={title} style={styles.header}>
      {aisle && (
        <View style={styles.mark}>
          <AisleTile aisle={aisle} size={TILE} />
        </View>
      )}
      <Text variant="section" color="labelMuted" style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

function flatten(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment ? flatten(child.props.children) : [child]
  );
}

const CARD_MARGIN = 16;
const HEADER = 40;
/** Larger than a check, so that the aisles are seen first. */
const TILE = 32;
const useStyles = createStyles((colors) => ({
  untitled: { paddingTop: GROUP_SPACE },
  header: {
    minHeight: HEADER,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: GROUP_SPACE - (HEADER - TILE) / 2,
    paddingHorizontal: MARGIN,
  },
  mark: { minWidth: axis.list - MARGIN },
  title: { flexShrink: 1 },
  open: { backgroundColor: colors.cell },
  line: {
    position: 'absolute',
    right: MARGIN,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
  },
  card: { marginHorizontal: CARD_MARGIN, overflow: 'hidden', borderCurve: 'continuous', backgroundColor: colors.cell },
  first: { borderTopLeftRadius: CARD_RADIUS, borderTopRightRadius: CARD_RADIUS },
  last: { borderBottomLeftRadius: CARD_RADIUS, borderBottomRightRadius: CARD_RADIUS },
}));
