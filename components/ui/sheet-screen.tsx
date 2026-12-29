import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MovingView, Still } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { CloseButton, useTabsBottom } from '@/components/ui/bars';
import { OnKeyboard } from '@/components/ui/on-keyboard';
import { TopBand } from '@/components/ui/veil';
import { BAR_GAP, MARGIN } from '@/constants/design';
import { appear, vanish } from '@/constants/motion';
import { useSize } from '@/hooks/use-size';
import { useColors } from '@/hooks/use-styles';
import { go } from '@/lib/navigation';

const isIos = Platform.OS === 'ios';

function Handle({ top }: { top: number }) {
  const c = useColors();
  return <View pointerEvents="none" style={[s.handlePlace, { top }]}><View style={[s.handle, { backgroundColor: c.onSurfaceFaint }]} /></View>;
}

type HeaderProps = {
  title: string;
  subtitle?: string;
  place: ReturnType<typeof useSize>['place'];
  scrolled?: SharedValue<number>;
  children?: ReactNode;
};

export function SheetHeader({ title, subtitle, place, scrolled, children }: HeaderProps) {
  const { top } = useSafeAreaInsets();
  return (
    <View {...place} style={[s.header, { paddingTop: isIos ? 20 : top + 12 }]}>
      <TopBand key={scrolled ? 'scrolled' : 'always'} scrolled={scrolled} />
      {isIos && <Handle top={7} />}
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Still>
            <MovingView key={title} entering={appear} exiting={vanish}><Text accessibilityRole="header" variant="title2" numberOfLines={subtitle ? 1 : 2}>{title}</Text></MovingView>
          </Still>
          {subtitle && <Text variant="subheadline" color="onSurfaceMuted" numberOfLines={2}>{subtitle}</Text>}
        </View>
        <CloseButton />
      </View>
      {children}
    </View>
  );
}

export function useSheetSpace() {
  const bottom = useTabsBottom();
  const { height: headerHeight, place: header } = useSize();
  const { height: floatingHeight, place: floating } = useSize();
  const { height: keyboard, progress } = useReanimatedKeyboardAnimation();
  const above = useAnimatedStyle(() => ({ height: floatingHeight - keyboard.get() - progress.get() * (bottom - BAR_GAP) + 10 }));
  return {
    underHeader: <View style={{ height: headerHeight + 4 }} />,
    underFloating: <Animated.View style={above} />,
    floatingHeight, header, floating,
  };
}

type Props = Pick<HeaderProps, 'title' | 'scrolled'> & {
  space: ReturnType<typeof useSheetSpace>;
  field: ReactNode;
  aboveField?: ReactNode;
  children: ReactNode;
};

export function SheetScreen({ title, space: { header, floating }, scrolled, field, aboveField, children }: Props) {
  const c = useColors();
  const bottom = useTabsBottom();
  return (
    <View onAccessibilityEscape={go.back} style={{ flex: 1, backgroundColor: c.page }}>
      {children}
      <SheetHeader title={title} place={header} scrolled={scrolled} />
      <OnKeyboard bottom={bottom} style={s.under}>
        <View {...floating} pointerEvents="box-none" style={[s.floating, { paddingBottom: bottom }]}>
          {aboveField}
          <View style={{ flexDirection: 'row' }}>{field}</View>
        </View>
      </OnKeyboard>
    </View>
  );
}

const s = StyleSheet.create({
  header: { position: 'absolute', top: 0, left: 0, right: 0, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: MARGIN },
  handlePlace: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3, opacity: 0.6 },
  under: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  floating: { gap: BAR_GAP, paddingHorizontal: MARGIN },
});
