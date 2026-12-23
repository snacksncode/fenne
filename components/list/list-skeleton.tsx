import { View } from 'react-native';
import { SkeletonRows } from '@/components/native/skeleton';
import { GROUP_SPACE, MARGIN, MARK, axis } from '@/constants/design';
import { createStyles } from '@/hooks/use-styles';

/** Two aisles, each with its tile and rows, in the places where they will be. */
export function ListSkeleton() {
  const styles = useStyles();
  return [3, 4].map((count) => (
    <View key={count}>
      <View style={styles.header}>
        <View style={styles.tile} />
        <View style={styles.name} />
      </View>
      <SkeletonRows count={count} start="check" hasValue />
    </View>
  ));
}

/** As in `SectionHeader`. */
const TILE = 32;
const HEADER = 40;
const useStyles = createStyles((colors) => ({
  header: {
    height: HEADER,
    flexDirection: 'row',
    alignItems: 'center',
    gap: axis.list - MARGIN - TILE,
    marginTop: GROUP_SPACE - (HEADER - TILE) / 2,
    paddingHorizontal: MARGIN,
  },
  tile: { width: TILE, height: TILE, borderRadius: MARK * 0.3, backgroundColor: colors.control },
  name: { width: 96, height: 11, borderRadius: 5, backgroundColor: colors.control },
}));
