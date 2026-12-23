import { Children, createContext, Fragment, isValidElement, use, type ReactNode } from 'react';
import { View } from 'react-native';
import { AisleTile } from '@/components/native/aisle-tile';
import { useLine } from '@/components/native/lines';
import { Text } from '@/components/native/text';
import { axis, CARD_RADIUS, GROUP_SPACE, MARGIN, MARK } from '@/constants/design';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles, SurfaceContext } from '@/hooks/use-styles';

/** From the edge of the screen to everything that is not glass. */
export const INSET = MARGIN;
export const CELL_RADIUS = CARD_RADIUS;

type Place = { isFirst: boolean; isLast: boolean };
/** Where a row is in its group. */
export const PlaceContext = createContext<Place>({ isFirst: true, isLast: true });

/** Inside `Found` the best row is the last one that can be seen, right above the field. */
export const UpwardContext = createContext(false);

type Props = {
  title?: string;
  /** On a card of its own. Only for the ingredients, everything else lies on the page, also in a sheet. */
  isCard?: boolean;
  /** Rows. */
  children: ReactNode;
};

/** A group of rows. A long list of rows puts each in `Placed` instead. */
export function Section({ title, isCard, children }: Props) {
  const styles = useStyles();
  const isUpward = use(UpwardContext);
  const rows = flatten(children);
  if (!rows.length) return null;
  const [top, bottom] = isUpward ? [rows.length - 1, 0] : [0, rows.length - 1];
  const placed = rows.map((row, index) => (
    <Placed key={index} isFirst={index === top} isLast={index === bottom} isCard={isCard}>
      {row}
    </Placed>
  ));
  return (
    <View style={!title && styles.untitled}>
      {title && <SectionHeader title={title} />}
      {isUpward ? <View style={styles.upward}>{placed}</View> : placed}
    </View>
  );
}

/** One row of a virtualized list. */
export function Placed({ children, isFirst, isLast, isCard }: Place & { isCard?: boolean; children: ReactNode }) {
  const row = <PlaceContext value={{ isFirst, isLast }}>{children}</PlaceContext>;
  return isCard ? <SurfaceContext value="card">{row}</SurfaceContext> : row;
}

/**
 * Around every row, whatever is in it: the line to the next row or the corners of a card. `lineStart` is where the texts of the row begin.
 */
export function RowFrame({ lineStart = MARGIN, children }: { lineStart?: number; children: ReactNode }) {
  const styles = useStyles();
  const { isFirst, isLast } = use(PlaceContext);
  if (use(SurfaceContext) === 'card') {
    return (
      <View style={[styles.card, isFirst && styles.first, isLast && styles.last]}>
        {children}
        {!isLast && <View style={[styles.line, { left: lineStart }]} />}
      </View>
    );
  }
  return (
    <View style={styles.open}>
      {children}
      {!isLast && <Line start={lineStart} />}
    </View>
  );
}

function Line({ start }: { start: number }) {
  const { line, isAlone } = useLine();
  return <View ref={line} style={[useStyles().line, { left: start }, isAlone && { opacity: 0 }]} />;
}

/** Above a group. With an aisle, also its colorful tile. */
export function SectionHeader({ title, aisle }: { title: string; aisle?: string }) {
  const styles = useStyles();
  const isLargeText = useLargeText();
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={title} style={styles.header}>
      {aisle && (
        <View style={styles.mark}>
          <AisleTile aisle={aisle} size={isLargeText ? MARK : TILE} />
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

const CARD_MARGIN = MARGIN;
const HEADER = 40;
/** Larger than a check, so that the aisles are seen first. In large text the tile grows by itself. */
const TILE = 32;
const useStyles = createStyles((colors) => ({
  upward: { flexDirection: 'column-reverse' },
  untitled: { paddingTop: GROUP_SPACE },
  header: {
    minHeight: HEADER,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: GROUP_SPACE - (HEADER - TILE) / 2,
    paddingHorizontal: MARGIN,
  },
  // Exactly to the texts of the rows, also when larger letters make the tile larger.
  mark: { width: axis.list - MARGIN },
  title: { flexShrink: 1 },
  open: { backgroundColor: colors.cell },
  line: {
    position: 'absolute',
    right: MARGIN,
    bottom: 0,
    // Not one pixel: on a dense screen the eye mixes so thin a line with the page and sees a third of its color.
    height: 1,
    backgroundColor: colors.separator,
  },
  card: { marginHorizontal: CARD_MARGIN, overflow: 'hidden', borderCurve: 'continuous', backgroundColor: colors.cell },
  first: { borderTopLeftRadius: CARD_RADIUS, borderTopRightRadius: CARD_RADIUS },
  last: { borderBottomLeftRadius: CARD_RADIUS, borderBottomRightRadius: CARD_RADIUS },
}));
