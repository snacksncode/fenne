import { Link } from 'expo-router';
import { useContext, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { CELL_RADIUS, INSET, PlaceContext } from '@/components/native/section';
import { SystemIcon, icons, type IconName } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { matchingParts } from '@/components/recipes/search';
import type { Colors } from '@/constants/colors';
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
  /** What was typed in the search, to stand out in the name. */
  query?: string;
  /** The only other thing in the row. */
  value?: string;
  /** A second line, only when something really has to be noticed. */
  note?: string;
  /** A second, gray line. Only in what a row opens, never in a list. */
  detail?: string;
  /** Before the name: a check, a tile or a symbol. */
  leading?: ReactNode;
  /** The width of `leading`, so that the line starts under the name. */
  leadingWidth?: number;
  /** At the end: a photo, a switch or a check. */
  trailing?: ReactNode;
  /** What a touch does, when the name does not say it. */
  action?: string;
  /** Leads further, so it gets an arrow. */
  isLink?: boolean;
  /** The row is a button: `tint` for an ordinary one, `destructive` for removing. */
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

/** A row of a card: a name and at most one value. */
export function Row({ actions = [], ...props }: Props) {
  const styles = useStyles();
  const { isFirst, isLast } = useContext(PlaceContext);
  const corners = [styles.card, isFirst && styles.first, isLast && styles.last];
  const swiped = actions.filter(({ isInSwipe }) => isInSwipe);

  const content = <Content {...props} actions={actions} hasLine={!isLast} />;
  return <View style={corners}>{swiped.length ? <Swipe actions={swiped}>{content}</Swipe> : content}</View>;
}

function Content({ hasLine, actions, ...props }: Props & { actions: RowAction[]; hasLine: boolean }) {
  const { name, query, value, note, detail, leading, leadingWidth = 28, trailing, action, isLink, tone, isMuted, isChecked, isExpanded, role = 'checkbox', onPress } = props;
  const styles = useStyles();
  const isLargeText = useLargeText();
  const direct = actions.filter((action) => action.onPress);
  // Not the style of `Pressable`, because the link of the menu can only pass a plain one.
  const [isPressed, setIsPressed] = useState(false);

  const color: keyof Colors = tone ?? (isMuted ? 'labelMuted' : 'label');
  const amount = !!value && (
    <Text color="labelMuted" style={isLargeText ? undefined : styles.value}>
      {value}
    </Text>
  );
  const row = (
    <Pressable
      accessible
      // Stronger than the role of the link that the menu needs.
      role={isChecked === undefined ? (onPress ? 'button' : undefined) : role}
      accessibilityState={{ checked: isChecked, expanded: isExpanded }}
      accessibilityLabel={[name, value, note, detail, action].filter(Boolean).join(', ')}
      accessibilityActions={direct.map(({ label }) => ({ name: label, label }))}
      onAccessibilityAction={({ nativeEvent }) => direct.find(({ label }) => label === nativeEvent.actionName)?.onPress?.()}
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
      {leading && <View style={{ minWidth: leadingWidth, alignItems: 'center' }}>{leading}</View>}
      <View style={styles.main}>
        <View style={styles.texts}>
          <Text color={color} numberOfLines={isLargeText ? undefined : 2}>
            {query ? <Matching query={query}>{name}</Matching> : name}
          </Text>
          {!!note && (
            <Text variant="subheadline" color="good" style={styles.note}>
              {note}
            </Text>
          )}
          {!!detail && (
            <Text variant="subheadline" color="labelMuted">
              {detail}
            </Text>
          )}
          {isLargeText && amount}
        </View>
        {!isLargeText && amount}
        {action && <Text color="tint">{action}</Text>}
        {trailing}
        {isLink && <SystemIcon of="chevron" size={14} color="labelFaint" weight="semibold" />}
        {isExpanded !== undefined && (
          <View style={isExpanded && styles.expanded}>
            <SystemIcon of="expand" size={14} color="labelFaint" weight="semibold" />
          </View>
        )}
        {hasLine && <View style={styles.line} />}
      </View>
    </Pressable>
  );
  // Only iOS has it. Android has the swipe and what the row opens.
  return actions.length && Platform.OS === 'ios' ? <Menu actions={actions}>{row}</Menu> : row;
}

const Matching = ({ query, children }: { query: string; children: string }) =>
  matchingParts(children, query).map(({ text, isMatch }, index) =>
    isMatch ? (
      <Text key={index} variant="headline">
        {text}
      </Text>
    ) : (
      text
    )
  );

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

function Swipe({ actions, children }: { actions: RowAction[]; children: ReactNode }) {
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
              style={({ pressed }) => [styles.action, isDestructive && styles.destructive, pressed && styles.actionPressed]}
            >
              <SystemIcon of={symbol} tint="#ffffff" weight="medium" />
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

const useStyles = createStyles((colors) => ({
  card: { marginHorizontal: INSET, overflow: 'hidden', borderCurve: 'continuous', backgroundColor: colors.cell },
  first: { borderTopLeftRadius: CELL_RADIUS, borderTopRightRadius: CELL_RADIUS },
  last: { borderBottomLeftRadius: CELL_RADIUS, borderBottomRightRadius: CELL_RADIUS },
  row: { flexDirection: 'row', gap: 14, paddingLeft: INSET, alignItems: 'center', backgroundColor: colors.cell },
  pressed: { backgroundColor: colors.cellPressed },
  main: { flex: 1, minHeight: 53, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingRight: INSET },
  texts: { flex: 1 },
  expanded: { transform: [{ rotate: '180deg' }] },
  note: { fontWeight: '600' },
  value: { maxWidth: '50%', textAlign: 'right' },
  line: { position: 'absolute', left: 0, right: INSET, bottom: 0, height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.separator },
  actions: { flexDirection: 'row' },
  action: { width: ACTION_WIDTH, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: colors.neutralFill },
  destructive: { backgroundColor: colors.destructiveFill },
  actionPressed: { opacity: 0.8 },
  actionLabel: { color: '#ffffff' },
}));
