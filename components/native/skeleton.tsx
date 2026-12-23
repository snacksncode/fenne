import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View, type DimensionValue } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { INSET, Placed, RowFrame } from '@/components/native/section';
import { Text } from '@/components/native/text';
import { axis, DAY_WIDTH, MARK, MEAL_PHOTO, PHOTO, rowHeight } from '@/constants/design';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  /** A second, small line. */
  hasDetail?: boolean;
  hasValue?: boolean;
  /** What stands before the name. */
  start?: 'check' | 'tile' | 'date' | 'letter' | 'none';
  hasPhoto?: boolean;
  /** As in `Row`. Without it the usual one for `start`. */
  height?: keyof typeof rowHeight;
  /** Another one has a name of another length. */
  index?: number;
};

/** A row that is still being fetched: as high as `Row`, with the same columns. */
export function RowSkeleton({ hasDetail, hasValue, start = 'none', hasPhoto, height, index = 0 }: Props) {
  const styles = useStyles();
  const kind = height ?? (start === 'none' && hasPhoto ? 'recipe' : usual[start]);
  const minHeight = rowHeight[kind];
  const photo = kind === 'meal' ? MEAL_PHOTO : PHOTO;
  const column = start === 'none' ? undefined : axis[start === 'date' || start === 'letter' ? 'date' : 'list'];
  // Under the name in large text, as in `Row`.
  const isLargeText = useLargeText();
  const value = hasValue && <Bar variant="subheadline" width={values[index % values.length]!} />;
  return (
    <RowFrame lineStart={column}>
      <Pulse>
        <View style={styles.row}>
          {column !== undefined && (
            <View style={{ width: column - INSET }}>
              {/* Only the first of a group has its letter. */}
              {(start !== 'letter' || index === 0) && <View style={[styles.fill, styles[start]]} />}
            </View>
          )}
          <View style={[styles.main, { minHeight }]}>
            <View style={styles.texts}>
              <Bar variant="headline" width={names[index % names.length]!} />
              {hasDetail && <Bar variant="footnote" width={details[index % details.length]!} />}
              {isLargeText && value}
            </View>
            {/* In a column of its own, or its height would be counted from the whole row. */}
            {!isLargeText && <View>{value}</View>}
            {hasPhoto && (
              <View style={[styles.fill, photo, { marginVertical: (minHeight - photo.height) / 2 - PADDING }]} />
            )}
          </View>
        </View>
      </Pulse>
    </RowFrame>
  );
}

/** A group of them, for a list that is still being fetched. */
export function SkeletonRows({ count = 6, ...props }: { count?: number } & Omit<Props, 'index'>) {
  const { t } = useTranslation('common');
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t('loading')}>
      {Array.from({ length: count }, (_, index) => (
        <Placed key={index} isFirst={index === 0} isLast={index === count - 1}>
          <RowSkeleton {...props} index={index} />
        </Placed>
      ))}
    </View>
  );
}

/** In the place of a text and exactly as high, also in large letters. */
function Bar({ variant, width }: { variant: 'headline' | 'subheadline' | 'footnote'; width: DimensionValue }) {
  const styles = useStyles();
  return (
    <View style={[styles.bar, { width }]}>
      <Text variant={variant} numberOfLines={1} style={styles.unseen}>
        {' '}
      </Text>
      <View style={[styles.fill, styles.ink]} />
    </View>
  );
}

/** Breathes slowly, and stands still when the phone asks for less motion. */
function Pulse({ children }: { children: ReactNode }) {
  const isStill = useReducedMotion();
  return <Animated.View style={!isStill && breathing}>{children}</Animated.View>;
}

const breathing = {
  animationName: { from: { opacity: 1 }, to: { opacity: 0.55 } },
  animationDuration: 900,
  animationIterationCount: 'infinite',
  animationDirection: 'alternate',
  animationTimingFunction: 'ease-in-out',
} as const;

const usual = { check: 'list', tile: 'home', date: 'meal', letter: 'recipe', none: 'list' } as const;
const names = ['58%', '42%', '70%', '50%', '64%', '38%'] as const;
const details = ['30%', '24%', '36%'] as const;
const values = [44, 56, 38] as const;
/** Of a row, above and below its texts. */
const PADDING = 8;
const useStyles = createStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: INSET },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: PADDING, paddingRight: INSET },
  texts: { flex: 1, gap: 1 },
  bar: { justifyContent: 'center' },
  unseen: { opacity: 0 },
  fill: { backgroundColor: colors.control },
  ink: { position: 'absolute', left: 0, right: 0, height: '56%', borderRadius: 5 },
  check: { width: MARK, height: MARK, borderRadius: MARK / 2 },
  tile: { width: MARK, height: MARK, borderRadius: MARK * 0.3 },
  date: { width: DAY_WIDTH, height: 40, borderRadius: 9 },
  letter: { width: 14, height: 16, borderRadius: 5 },
  none: {},
}));
