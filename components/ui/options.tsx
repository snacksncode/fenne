import { ArrowRight, Check, ChevronDown, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { MovingView, Still } from '@/components/native/moving-view';
import { Swap } from '@/components/ui/swap';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { BUTTON_HEIGHT, CARD_RADIUS } from '@/constants/design';
import { appear, vanish } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';

export type Option = {
  /** Of an option whose name changes while it stays the same one. */
  id?: string;
  name: string;
  /** What is read aloud, when the name alone does not say enough. */
  label?: string;
  Icon?: LucideIcon;
  color?: string;
  /** It opens the choice of this value. */
  value?: string;
  isDestructive?: boolean;
  isChosen?: boolean;
  /** It is being saved. */
  isBusy?: boolean;
  onPress?: () => void;
};

const ROW = 56;
const gapOf = (isCompact?: boolean) => (isCompact ? 3 : 4);
/** How high a menu with so many options is, when every name is in one line. */
export const tallOf = (count: number, isCompact?: boolean) => count * (ROW + gapOf(isCompact)) - gapOf(isCompact);

type RowsProps = {
  options: Option[];
  /** One line for each, always as high as `tallOf` says, and new ones fade in on the glass. For a menu that changes in place. */
  isCompact?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** All menus with options: separate rows of glass with a small gap. Position, width and motion are up to the screen. */
export function OptionRows({ options, isCompact, style }: RowsProps) {
  return (
    <View style={[{ gap: gapOf(isCompact) }, style]}>
      <Still>{options.map(({ id, ...option }, index) => <OptionRow key={id ?? option.name} {...option} isCompact={isCompact} isFirst={index === 0} isLast={index === options.length - 1} />)}</Still>
    </View>
  );
}

function OptionRow({ name, label, Icon, color, value, isDestructive, isChosen, isBusy, onPress, isCompact, isFirst, isLast }: Option & { isCompact?: boolean; isFirst: boolean; isLast: boolean }) {
  const c = useColors();
  const front = isDestructive ? c.danger : undefined;
  const shape = [s.apart, isFirst && s.first, isLast && s.last];
  return (
    <GlassTouch
      accessibilityLabel={label ?? (value ? `${name}, ${value}` : name)}
      accessibilityState={{ selected: isChosen, busy: isBusy }}
      onPress={onPress}
      tint={c.menu}
      edge={c.cardOutline}
      style={shape}
    >
      <View style={[StyleSheet.absoluteFill, shape, { backgroundColor: c.menuCover }]} />
      <MovingView entering={isCompact ? appear : undefined} style={[s.option, isCompact && s.compact]}>
        {Icon && <Icon size={24} color={front ?? color ?? c.accentIcon} strokeWidth={2.2} />}
        <Text variant="headline" numberOfLines={isCompact ? 1 : 2} maxFontSizeMultiplier={1.6} style={[value && !isCompact ? s.beside : s.fill, { color: front ?? c.onSurface }]}>{name}</Text>
        {value && <Text variant="subheadline" color="onSurfaceMuted" numberOfLines={1} maxFontSizeMultiplier={isCompact ? 1.6 : 1.4} style={!isCompact && s.value}>{value}</Text>}
        {value && <ChevronDown size={20} color={c.onSurfaceFaint} strokeWidth={2.5} style={s.arrow} />}
        {isBusy && <ActivityIndicator color={c.onSurface} />}
        {isChosen && <MovingView entering={appear} exiting={vanish}><Check size={22} color={c.accentIcon} strokeWidth={2.6} /></MovingView>}
      </MovingView>
    </GlassTouch>
  );
}

/** Every big button. `isQuiet` for the second one next to the main one, `isDanger` for what takes something away. */
export function BigButton({ text, Icon, isQuiet, isDanger, isOff, isBusy, onPress, style }: { text: string; Icon?: LucideIcon; isQuiet?: boolean; isDanger?: boolean; isOff?: boolean; /** It is being sent. */ isBusy?: boolean; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const color = isOff ? c.onPrimaryOff : isDanger ? (isQuiet ? c.danger : c.onAction) : isQuiet ? c.onSurface : c.onPrimary;
  const icon = Icon && <Swap id={isBusy ? 'busy' : 'ready'} style={s.sign}>{isBusy ? <ActivityIndicator color={color} /> : <Icon size={22} color={color} strokeWidth={2.2} />}</Swap>;
  // An arrow to the right shows where it goes, so it is after the words.
  const isNext = Icon === ArrowRight;
  return (
    <GlassTouch
      accessibilityLabel={text}
      accessibilityState={{ disabled: isOff, busy: isBusy }}
      disabled={isOff || isBusy}
      onPress={onPress}
      containerStyle={style}
      tint={isQuiet || isOff ? undefined : isDanger ? c.dangerAction : c.primary}
      isStrong={!isQuiet && !isOff}
      style={s.button}>
      {/* It can become the button for something else in the same place. */}
      <Swap id={text} style={s.inButton}>
        {!isNext && icon}
        <Text variant="headline" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.6} style={{ color, flexShrink: 1 }}>{text}</Text>
        {isNext && icon}
      </Swap>
    </GlassTouch>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  beside: { flexShrink: 0, maxWidth: '60%' },
  value: { flex: 1, textAlign: 'right' },
  arrow: { marginLeft: -6 },
  sign: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  inButton: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  option: { minHeight: ROW, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18 },
  compact: { gap: 14 },
  apart: { borderRadius: 8, borderCurve: 'continuous' },
  first: { borderTopLeftRadius: CARD_RADIUS, borderTopRightRadius: CARD_RADIUS },
  last: { borderBottomLeftRadius: CARD_RADIUS, borderBottomRightRadius: CARD_RADIUS },
  button: { minHeight: BUTTON_HEIGHT, borderRadius: BUTTON_HEIGHT / 2, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
});
