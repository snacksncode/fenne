import { Children, createContext, Fragment, isValidElement, type ReactNode } from 'react';
import { View } from 'react-native';
import { AisleTile } from '@/components/native/aisle-tile';
import { Text } from '@/components/native/text';
import { createStyles } from '@/hooks/use-styles';

/** The measures of a grouped list in iOS. */
export const INSET = 20;
export const CELL_RADIUS = 26;

type Place = { isFirst: boolean; isLast: boolean };
/** Where a row is in its card: it rounds the corners and draws a line between rows. */
export const PlaceContext = createContext<Place>({ isFirst: true, isLast: true });

type Props = {
  title?: string;
  /** Rows. */
  children: ReactNode;
};

/** A group of rows on one card. A long list of rows puts each in `Placed` instead. */
export function Section({ title, children }: Props) {
  const styles = useStyles();
  const rows = flatten(children);
  if (!rows.length) return null;
  return (
    <View style={!title && styles.untitled}>
      {title && <SectionHeader title={title} />}
      {rows.map((row, index) => (
        <Placed key={index} isFirst={index === 0} isLast={index === rows.length - 1}>
          {row}
        </Placed>
      ))}
    </View>
  );
}

/** One row of a virtualized list. */
export const Placed = ({ children, isFirst, isLast }: Place & { children: ReactNode }) => (
  <PlaceContext value={{ isFirst, isLast }}>{children}</PlaceContext>
);

/** Above a card. With an aisle, also its colorful symbol. */
export function SectionHeader({ title, aisle }: { title: string; aisle?: string }) {
  const styles = useStyles();
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={title} style={[styles.header, !!aisle && styles.withTile]}>
      {aisle && <AisleTile aisle={aisle} />}
      <Text variant="headline" color={aisle ? 'label' : 'labelMuted'} style={styles.title}>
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

const useStyles = createStyles(() => ({
  untitled: { paddingTop: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 30, paddingBottom: 8, paddingHorizontal: INSET * 2 },
  withTile: { gap: 14 },
  title: { flexShrink: 1 },
}));
