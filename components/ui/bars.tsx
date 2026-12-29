import { atom } from 'jotai';
import { ChevronLeft, CircleX, type LucideIcon, Search, X } from 'lucide-react-native';
import type { ReactNode, Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, TextInput, type TextInputInstance, View } from 'react-native';
import { MovingView } from '@/components/native/moving-view';
import { Glass } from '@/components/native/glass';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { OnKeyboard } from '@/components/ui/on-keyboard';
import { Swap } from '@/components/ui/swap';
import { BAR_GAP as GAP, BAR_HEIGHT as FIELD, FLOAT, inField, TAB_BAR_HEIGHT as BAR, type } from '@/constants/design';
import { appear, vanish } from '@/constants/motion';
import { useBottomInset } from '@/hooks/use-bottom-inset';
import { useColors } from '@/hooks/use-styles';
import { caret } from '@/lib/caret';
import { go } from '@/lib/navigation';

export const useTabsBottom = () => {
  const inset = useBottomInset();
  return Platform.OS === 'ios' ? Math.max(inset - 12, 12) : inset + 8;
};
export const useDockHeight = ({ hasDock, hasTabs }: { hasDock?: boolean; hasTabs?: boolean }) => useTabsBottom() + (hasTabs ? BAR + GAP : 0) + (hasDock ? FIELD : 0) + 24;

export const useDockDrop = ({ hasTabs }: { hasTabs?: boolean }) => useTabsBottom() + (hasTabs ? BAR : -GAP);

export const useDimHeight = () => useTabsBottom() + BAR + 1;
export const isDockDimmedAtom = atom(false);
export const raised = { zIndex: 2 };

export function Dock({ hasTabs, isDimmed, children }: { hasTabs?: boolean; isDimmed?: boolean; children: ReactNode }) {
  const c = useColors();
  const dimmed = useDimHeight();
  const bottom = useTabsBottom() + (hasTabs ? BAR + GAP : 0);
  return (
    <OnKeyboard bottom={bottom} style={s.dock}>
      <View pointerEvents="box-none" style={[s.dockRow, { paddingBottom: bottom }]}>
        {children}
        {isDimmed && <MovingView pointerEvents="none" entering={appear} exiting={vanish} style={[s.dim, { bottom: hasTabs ? dimmed : 0, backgroundColor: c.scrim }]} />}
      </View>
    </OnKeyboard>
  );
}

type FieldProps = { ref?: Ref<TextInputInstance>; placeholder: string; value: string; onChange: (value: string) => void; onSubmit?: () => void; isFocused?: boolean; onFocusChange?: (isFocused: boolean) => void; Icon?: LucideIcon; children?: ReactNode };
export function GlassField({ ref, placeholder, value, onChange, onSubmit, isFocused, onFocusChange, Icon = Search, children }: FieldProps) {
  const { t } = useTranslation();
  const c = useColors();
  return (
    <Glass isAlive style={s.field}>
      <Icon size={20} color={c.onSurfaceMuted} strokeWidth={2} />
      <TextInput
        ref={ref}
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        autoFocus={isFocused}
        autoCorrect={false}
        maxFontSizeMultiplier={1.6}
        onBlur={() => onFocusChange?.(false)}
        onChangeText={onChange}
        onFocus={() => onFocusChange?.(true)}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={c.onSurfaceMuted}
        returnKeyType="default"
        submitBehavior={onSubmit ? 'submit' : 'blurAndSubmit'}
        {...caret(c.active)}
        style={[inField(type.body), s.input, { color: c.onSurface }]}
        value={value}
      />
      {children}
      {value !== '' && (
        <MovingView entering={appear} exiting={vanish}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('clear')} onPress={() => onChange('')} style={s.clear}>
            <CircleX size={20} color={c.onSurfaceMuted} strokeWidth={2} />
          </Pressable>
        </MovingView>
      )}
    </Glass>
  );
}
export function FieldButton({ placeholder, onPress }: { placeholder: string; onPress: () => void }) {
  const c = useColors();
  return (
    <GlassTouch accessibilityRole="search" accessibilityLabel={placeholder} onPress={onPress} containerStyle={{ flex: 1 }} style={s.field}>
      <Search size={20} color={c.onSurfaceMuted} strokeWidth={2} />
      <Text numberOfLines={1} maxFontSizeMultiplier={1.4} color="onSurfaceMuted" style={{ flex: 1, paddingRight: 14 }}>{placeholder}</Text>
    </GlassTouch>
  );
}

export function DockButton({ label, Icon, isMain, isRaised, onPress }: { label: string; Icon: LucideIcon; isMain?: boolean; isRaised?: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <GlassTouch accessibilityLabel={label} onPress={onPress} containerStyle={isRaised && raised} tint={isMain ? c.primary : undefined} isStrong={isMain} style={s.round}>
      <Swap id={label}><Icon size={isMain ? 24 : 22} color={isMain ? c.onPrimary : c.onSurface} strokeWidth={isMain ? 2.4 : 2.1} /></Swap>
    </GlassTouch>
  );
}

export function TopButton({ label, Icon, onPress }: { label: string; Icon: LucideIcon; onPress?: () => void }) {
  const c = useColors();
  return (
    <GlassTouch accessibilityLabel={label} onPress={onPress} style={s.top}>
      <Swap id={label}><Icon size={22} color={c.onSurface} strokeWidth={2.2} /></Swap>
    </GlassTouch>
  );
}
export function BackButton() {
  const { t } = useTranslation();
  return <TopButton label={t('back')} Icon={ChevronLeft} onPress={go.back} />;
}
export function CloseButton({ onPress = go.back }: { onPress?: () => void }) {
  const { t } = useTranslation();
  return <TopButton label={t('close')} Icon={X} onPress={onPress} />;
}

const s = StyleSheet.create({
  dim: { position: 'absolute', top: -3000, left: 0, right: 0, zIndex: 1 },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  dockRow: { flexDirection: 'row', gap: GAP, paddingHorizontal: FLOAT },
  field: { flex: 1, height: FIELD, borderRadius: FIELD / 2, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16 },
  input: { flex: 1, height: '100%', padding: 0, paddingRight: 8 },
  clear: { width: 44, height: 44, marginLeft: -10, marginRight: 3, alignItems: 'center', justifyContent: 'center' },
  round: { width: FIELD, height: FIELD, borderRadius: FIELD / 2, alignItems: 'center', justifyContent: 'center' },
  top: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
