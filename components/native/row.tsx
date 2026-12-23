import { Link } from 'expo-router';
import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { INSET, RowFrame } from '@/components/native/section';
import { Strike } from '@/components/native/strike';
import { SystemIcon, icons, type IconName } from '@/components/native/system-icon';
import { Text, type NativeTextProps } from '@/components/native/text';
import { matchingParts } from '@/components/recipes/search';
import type { Colors } from '@/constants/colors';
import { axis, rowHeight } from '@/constants/design';
import { useCheckProgress } from '@/hooks/use-check-progress';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

export type RowAction = {
  label: string;
  symbol: IconName;
  isDestructive?: boolean;
  /** Also under a swipe. At most two, the most common ones. */
  isInSwipe?: boolean;
  onPress?: () => void;
  /** Opens a further menu. */
  choices?: { label: string; onPress: () => void }[];
};

type Props = {
  name: string;
  /** What was typed in the search, to stand out in the name and in `detail`. */
  query?: string;
  /** The only other thing in the row. */
  value?: string;
  /** A second line, only when something really has to be noticed. */
  note?: string;
  /** A second, gray line. Only in what a row opens, and among results to say why this one was found. */
  detail?: string;
  /** Before the name: a check, a tile or a symbol. */
  leading?: ReactNode;
  /** Where the texts start, for a row without `leading` that stands under a mark, or in the Menu. */
  start?: keyof typeof axis;
  height?: keyof typeof rowHeight;
  /** At the end: a photo, a switch or a check. */
  trailing?: ReactNode;
  /** What a picture in the row says, for a screen reader. */
  spoken?: string;
  /** What a touch does, when the name does not say it. */
  action?: string;
  /** Leads further, so it gets an arrow. */
  isLink?: boolean;
  /** The row is a button. Only removing has a color of its own. */
  tone?: 'tint' | 'destructive';
  isMuted?: boolean;
  /** Unfolds more rows under itself. */
  isExpanded?: boolean;
  /** Makes the row a checkbox or, with `role`, a switch. */
  isChecked?: boolean;
  role?: 'checkbox' | 'switch';
  /** The menu after holding the row. The same things have to be possible in what the row opens. */
  actions?: RowAction[];
  onPress?: () => void;
};

/** A name and at most one value. */
export function Row({ actions = [], ...props }: Props) {
  const swiped = actions.filter(({ isInSwipe }) => isInSwipe);
  const { leading, start = leading ? 'list' : undefined } = props;
  const content = <Content {...props} actions={actions} />;
  return (
    <RowFrame lineStart={start && axis[start]}>
      {swiped.length ? <Swipe actions={swiped}>{content}</Swipe> : content}
    </RowFrame>
  );
}

function Content({ actions, ...props }: Props & { actions: RowAction[] }) {
  const {
    name,
    query,
    value,
    note,
    detail,
    leading,
    start = leading ? 'list' : undefined,
    height = 'list',
    trailing,
    spoken,
    action,
    isLink,
    tone,
    isMuted,
    isChecked,
    isExpanded,
    role = 'checkbox',
    onPress,
  } = props;
  const styles = useStyles();
  const isLargeText = useLargeText();
  // In the Menu every row is equally high, so a second line under the name leaves room for only one line of it.
  const lines = isLargeText ? 4 : height === 'meal' && detail ? 1 : 2;
  const direct = actions.filter((action) => action.onPress);
  // Not the style of `Pressable`, because the link of the menu can only pass a plain one.
  const [isPressed, setIsPressed] = useState(false);

  const color: keyof Colors = tone === 'destructive' ? tone : isMuted ? 'labelMuted' : 'label';
  const amount = !!value && (
    <Text variant="subheadline" color="labelMuted" numberOfLines={2} style={isLargeText ? undefined : styles.value}>
      {value}
    </Text>
  );
  const row = (
    <Pressable
      accessible
      // Stronger than the role of the link that the menu needs.
      role={isChecked === undefined ? (onPress ? 'button' : undefined) : role}
      accessibilityState={{ checked: isChecked, expanded: isExpanded }}
      accessibilityLabel={[name, value, note, detail, spoken, action].filter(Boolean).join(', ')}
      accessibilityActions={direct.map(({ label }) => ({ name: label, label }))}
      onAccessibilityAction={({ nativeEvent }) =>
        direct.find(({ label }) => label === nativeEvent.actionName)?.onPress?.()
      }
      disabled={!onPress && !actions.length}
      onPress={(event: GestureResponderEvent) => {
        // The menu needs a link around the row, but where the row leads is up to `onPress`.
        event.preventDefault();
        if (!onPress) return;
        if (isChecked === undefined) haptics.tap();
        else haptics.check();
        onPress();
      }}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      style={StyleSheet.flatten([styles.row, isPressed && !!onPress && styles.pressed])}
    >
      {start && <View style={{ minWidth: axis[start] - INSET, alignItems: 'flex-start' }}>{leading}</View>}
      <View style={[styles.main, { minHeight: rowHeight[height] + (note ? NOTE : 0) }]}>
        <View style={styles.texts}>
          {isChecked === undefined || role === 'switch' || query ? (
            // In larger letters long words would break in the middle.
            <Marked
              query={color === 'label' ? query : undefined}
              variant="headline"
              color={color}
              numberOfLines={lines}
            >
              {name}
            </Marked>
          ) : (
            <Checked isMuted={isMuted} isStruck={isMuted && isChecked} numberOfLines={lines}>
              {name}
            </Checked>
          )}
          {!!note && (
            <Text variant="footnote" color={isMuted ? 'labelMuted' : 'good'} numberOfLines={2}>
              {note}
            </Text>
          )}
          {!!detail && (
            <Marked query={query} variant="footnote" color="labelMuted" numberOfLines={2}>
              {detail}
            </Marked>
          )}
          {isLargeText && amount}
        </View>
        {!isLargeText && amount}
        {action && (
          <Text variant="section" numberOfLines={1} style={styles.word}>
            {action}
          </Text>
        )}
        {trailing}
        {isLink && <SystemIcon of="chevron" size={18} color="labelFaint" />}
        {isExpanded !== undefined && (
          <View style={isExpanded && styles.expanded}>
            <SystemIcon of="expand" size={18} color="labelFaint" />
          </View>
        )}
      </View>
    </Pressable>
  );
  // Only iOS has it. Android has the swipe and what the row opens.
  return actions.length && Platform.OS === 'ios' ? <Menu actions={actions}>{row}</Menu> : row;
}

type CheckedProps = { isMuted?: boolean; isStruck?: boolean; numberOfLines?: number; children: string };

const Checked = ({ isStruck, ...props }: CheckedProps) => <Strike progress={useCheckProgress(!!isStruck)} {...props} />;

type MarkedProps = Pick<NativeTextProps, 'variant' | 'color' | 'numberOfLines'> & { query?: string; children: string };

/** What was typed stands out from the quieter rest. It keeps the shape of the letters, so nothing moves while typing. */
function Marked({ query, variant, color, numberOfLines, children }: MarkedProps) {
  const parts = query ? matchingParts(children, query) : [];
  const isMarked = parts.some(({ isMatch }) => isMatch);
  return (
    <Text variant={variant} color={isMarked ? 'labelMuted' : color} numberOfLines={numberOfLines}>
      {isMarked
        ? parts.map(({ text, isMatch }, index) =>
            isMatch ? (
              <Text key={index} variant={variant}>
                {text}
              </Text>
            ) : (
              text
            )
          )
        : children}
    </Text>
  );
}

/** The system's menu after holding. */
function Menu({ actions, children }: { actions: RowAction[]; children: ReactElement }) {
  return (
    <Link href="/" asChild>
      <Link.Trigger>{children}</Link.Trigger>
      <Link.Menu>
        {actions.map(({ label, symbol, isDestructive, onPress, choices }) =>
          choices ? (
            <Link.Menu key={label} title={label} icon={icons[symbol].ios}>
              {choices.map((choice) => (
                <Link.MenuAction key={choice.label} onPress={choice.onPress}>
                  {choice.label}
                </Link.MenuAction>
              ))}
            </Link.Menu>
          ) : (
            <Link.MenuAction key={label} icon={icons[symbol].ios} destructive={isDestructive} onPress={onPress}>
              {label}
            </Link.MenuAction>
          )
        )}
      </Link.Menu>
    </Link>
  );
}

const ACTION_WIDTH = 78;

export function Swipe({ actions, children }: { actions: RowAction[]; children: ReactNode }) {
  const styles = useStyles();
  const swipe = useRef<SwipeableMethods>(null);
  return (
    <ReanimatedSwipeable
      ref={swipe}
      friction={1}
      rightThreshold={ACTION_WIDTH / 2}
      overshootFriction={8}
      // A slightly slanted scroll must not move the row.
      dragOffsetFromRight={-16}
      renderRightActions={(progress) => (
        <Actions progress={progress}>
          {actions.map(({ label, symbol, isDestructive, onPress }) => (
            <Pressable
              key={label}
              onPress={() => {
                haptics.tap();
                swipe.current?.close();
                onPress?.();
              }}
              style={({ pressed }) => [
                styles.action,
                isDestructive && styles.destructive,
                pressed && styles.actionPressed,
              ]}
            >
              <SystemIcon of={symbol} tint="#ffffff" />
              <Text variant="footnote" maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.actionLabel}>
                {label}
              </Text>
            </Pressable>
          ))}
        </Actions>
      )}
    >
      {children}
    </ReanimatedSwipeable>
  );
}

/** Not drawn before the swipe, or they would stick out from under a row lifted by the menu. */
function Actions({ progress, children }: { progress: SharedValue<number>; children: ReactNode }) {
  const styles = useStyles();
  const shown = useAnimatedStyle(() => ({ opacity: progress.get() > 0 ? 1 : 0 }));
  return (
    // The menu has the same, and hidden buttons would be read before every row.
    <Animated.View
      style={[styles.actions, shown]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {children}
    </Animated.View>
  );
}

/** What a second line adds to the height of a row. */
const NOTE = 12;
const useStyles = createStyles((colors) => ({
  row: { flexDirection: 'row', paddingLeft: INSET, alignItems: 'center', backgroundColor: colors.cell },
  pressed: { backgroundColor: colors.cellPressed },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingRight: INSET },
  texts: { flex: 1, gap: 1 },
  expanded: { transform: [{ rotate: '180deg' }] },
  // As wide as it needs, but the name always keeps more than half.
  value: { maxWidth: '45%', textAlign: 'right' },
  word: { maxWidth: '40%' },
  actions: { flexDirection: 'row' },
  action: {
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    backgroundColor: colors.neutralFill,
  },
  destructive: { backgroundColor: colors.destructiveFill },
  actionPressed: { opacity: 0.8 },
  actionLabel: { color: '#ffffff' },
}));
