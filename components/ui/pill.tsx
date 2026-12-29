import { useTranslation } from 'react-i18next';
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native';
import { Glass } from '@/components/native/glass';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { OpenArrow } from '@/components/ui/open-arrow';
import { useColors } from '@/hooks/use-styles';

type Props = {
  amount?: string;
  ask?: string;
  label?: string;
  canChange?: boolean;
  isOpen?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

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
