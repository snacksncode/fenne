import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MovingView } from '@/components/native/moving-view';
import { GlassTouch } from '@/components/native/glass-touch';
import { Spinner } from '@/components/native/spinner';
import { Text } from '@/components/native/text';
import { OpenArrow } from '@/components/ui/open-arrow';
import { Switch } from '@/components/ui/switch';
import { BUTTON_GAP, CARD_RADIUS, MARGIN } from '@/constants/design';
import { appear, moving } from '@/constants/motion';
import { useLargeText } from '@/hooks/use-large-text';
import { useAisleColors, useCard, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

export function Card({ children }: { children: ReactNode }) {
  const card = useCard();
  return <MovingView layout={moving} style={[s.card, card]}>{children}</MovingView>;
}

export function RowIcon({ Icon, color }: { Icon: LucideIcon; color?: string }) {
  const c = useColors();
  return <View style={s.icon}><Icon size={24} color={color ?? c.onTile} strokeWidth={2.2} /></View>;
}

type RowProps = {
  name: string;
  Icon: LucideIcon;
  iconColor?: string;
  textColor?: string;
  value?: string;
  leads?: 'next' | 'open';
  isOpen?: boolean;
  detail?: string;
  isBusy?: boolean;
  onPress?: () => void;
};
export function Row({ name, Icon, iconColor, textColor, value, leads, isOpen, detail, isBusy, onPress }: RowProps) {
  const c = useColors();
  const isLargeText = useLargeText();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${name}, ${detail}` : name}
      accessibilityValue={value ? { text: value } : undefined}
      accessibilityState={{ busy: isBusy, disabled: isBusy || !onPress }}
      disabled={isBusy || !onPress}
      onPress={onPress}
      style={({ pressed }) => [s.row, pressed && { backgroundColor: c.pressed }]}
    >
      <RowIcon Icon={Icon} color={iconColor} />
      <View style={[s.words, isLargeText && s.stacked]}>
        <Text variant="headline" numberOfLines={2} style={[!isLargeText && s.name, { color: textColor ?? c.onSurface }]}>{name}</Text>
        {value && <Text variant="subheadline" numberOfLines={1} color="onSurfaceMuted" style={{ flexShrink: 1 }}>{value}</Text>}
        {detail && <Text variant="footnote" color="onSurfaceMuted" style={{ width: '100%' }}>{detail}</Text>}
      </View>
      {isBusy && <MovingView entering={appear}><Spinner /></MovingView>}
      {!isBusy && leads === 'open' && <View style={{ marginHorizontal: -4 }}><OpenArrow isOpen={isOpen} /></View>}
      {!isBusy && leads === 'next' && <ChevronRight size={20} color={c.onSurfaceFaint} strokeWidth={2.5} style={{ marginRight: -6 }} />}
    </Pressable>
  );
}

export function SwitchRow({ name, Icon, iconColor, isOn, onChange }: { name: string; Icon?: LucideIcon; iconColor?: string; isOn: boolean; onChange: (isOn: boolean) => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={name}
      accessibilityState={{ checked: isOn }}
      onPress={() => {
        haptics.select();
        onChange(!isOn);
      }}
      style={({ pressed }) => [s.row, !Icon && { paddingLeft: 16 }, pressed && { backgroundColor: c.pressed }]}
    >
      {Icon && <RowIcon Icon={Icon} color={iconColor} />}
      <Text variant="headline" numberOfLines={2} style={{ flex: 1 }}>{name}</Text>
      <Switch isOn={isOn} onChange={onChange} />
    </Pressable>
  );
}

const others = ['chemia', 'napoje', 'do-pieczenia', 'warzywa-i-owoce'];

export function Avatar({ name, isMe, place = 0, size = 36 }: { name: string; isMe?: boolean; place?: number; size?: number }) {
  const c = useColors();
  const other = useAisleColors(others[place % others.length]!);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.avatar, { width: size, height: size, backgroundColor: isMe ? c.pill : other.tile }]}>
      <Text variant={size > 40 ? 'date' : 'headline'} maxFontSizeMultiplier={1.4} style={{ color: isMe ? c.onPill : other.name }}>{name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

type Choice<Value> = { chosen?: Value; onChoose: (value: Value) => void };

export function Chips<Value extends string>({ options, chosen, onChoose, nameOf }: Choice<Value> & { options: Value[]; nameOf?: (value: Value) => string }) {
  const c = useColors();
  return (
    <View accessibilityRole="radiogroup" style={s.chips}>
      {options.map((value) => (
        <GlassTouch
          key={value}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === chosen }}
          onPress={() => {
            if (value !== chosen) haptics.select();
            onChoose(value);
          }}
          tint={value === chosen ? c.selected : c.card}
          edge={value === chosen ? c.selected : c.cardOutline}
          style={s.chip}
        >
          <Text variant="headline" style={{ color: value === chosen ? c.onSelected : c.onSurface }}>{nameOf ? nameOf(value) : value}</Text>
        </GlassTouch>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: CARD_RADIUS, borderCurve: 'continuous', paddingVertical: 8, overflow: 'hidden' },
  row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8, paddingLeft: 14, paddingRight: 16 },
  words: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12 },
  stacked: { flexDirection: 'column', flexWrap: 'nowrap', alignItems: 'flex-start' },
  name: { flexGrow: 1, flexShrink: 1 },
  avatar: { borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: BUTTON_GAP, paddingHorizontal: MARGIN },
  chip: { minWidth: 56, minHeight: 44, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 6, alignItems: 'center', justifyContent: 'center' },
});
export const rowStyle = s.row;
