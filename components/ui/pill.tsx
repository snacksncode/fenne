import { useTranslation } from 'react-i18next';
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native';
import { Glass } from '@/components/native/glass';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { OpenArrow } from '@/components/ui/open-arrow';
import { useColors } from '@/hooks/use-styles';

type Props = {
  amount?: string;
  /** What it says without an amount, when it can be changed. An arrow alone would not say what it opens. */
  ask?: string;
  label?: string;
  /** The arrow, for a pill without `onPress` in a row that opens this amount to be changed. */
  canChange?: boolean;
  /** When it opens something right under itself. */
  isOpen?: boolean;
  /** Missing when the pill is a part of a larger button, which has the label too. */
  onPress?: () => void;
  /** Of what can be touched, larger than the pill itself. */
  style?: StyleProp<ViewStyle>;
};

/** The amount at the end of a row. Orange with an arrow when a touch leads to changing this amount. Quiet when it only tells, and when there is no amount yet, so that what is missing does not shout louder than what is known. */
export function Pill({ amount, ask, label, canChange, isOpen, onPress, style }: Props) {
  const c = useColors();
  const { t } = useTranslation('products');
  const hasArrow = canChange || !!onPress;
  if (!amount && !hasArrow) return null;
  const isActive = !!amount && hasArrow;
  const look = { tint: isActive ? c.pill : c.control, edge: isActive ? c.pillOutline : c.cardOutline };
  const inside = (
    <>
      <Text variant="section" numberOfLines={1} maxFontSizeMultiplier={1.6} color={isActive ? 'onPill' : amount ? 'onControl' : 'onSurfaceMuted'} style={{ flexShrink: 1 }}>{amount || (ask ?? t('card.write_amount'))}</Text>
      {hasArrow && <OpenArrow isOpen={isOpen} size={14} color={isActive ? c.onPill : c.onSurfaceMuted} strokeWidth={2.6} />}
    </>
  );
  // The row around it opens the amount, and the pill still answers to the finger.
  if (!onPress) return <Glass {...look} isAlive={hasArrow} style={[s.pill, !hasArrow && s.still, style]}>{inside}</Glass>;
  return (
    <GlassTouch
      {...look}
      accessibilityLabel={label}
      accessibilityState={isOpen === undefined ? undefined : { expanded: isOpen }}
      onPress={onPress}
      containerStyle={style}
      style={s.pill}
    >
      {inside}
    </GlassTouch>
  );
}

const s = StyleSheet.create({
  pill: { minHeight: 28, borderRadius: 14, paddingVertical: 2, paddingLeft: 10, paddingRight: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  still: { paddingRight: 10 },
});
