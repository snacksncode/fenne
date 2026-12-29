import { useSetAtom } from 'jotai';
import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass } from '@/components/native/glass';
import { BAR_GAP, BAR_HEIGHT, CARD_RADIUS, FLOAT, MARGIN, TAB_BAR_HEIGHT } from '@/constants/design';
import { appear, grow, shrink, vanish } from '@/constants/motion';
import { useBackButton } from '@/hooks/use-back-button';
import { useBottomInset } from '@/hooks/use-bottom-inset';
import { useColors } from '@/hooks/use-styles';
import { isDockDimmedAtom, useDimHeight, useTabsBottom } from '@/components/ui/bars';
import { OnKeyboard } from '@/components/ui/on-keyboard';
import { Portal } from '@/components/ui/portal';
import { type Option, OptionRows, tallOf } from '@/components/ui/options';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  options?: Option[];
  /** In place of the options, on one glass. */
  panel?: Panel;
  /** A choice does not close it, when a few can be chosen. */
  staysOpen?: boolean;
  width?: number;
  /** How many round buttons of the `Dock` stand to the right of the one that opened it. That one closes it too: it `isRaised` above a `Dock` that `isDimmed`. */
  after?: number;
  /** That `Dock` stands above the tabs. */
  hasTabs?: boolean;
  /** The row that opened it, in place of a button of the `Dock`. */
  row?: Place;
};
export type Panel = { height: number; content: ReactNode };
/** In the window. */
export type Place = { x: number; y: number; width: number; height: number };

const BESIDE = 4;
/** Free at the top and at the bottom of the screen. */
const EDGE = 12;

/** A menu that grows out of its button, wherever that is, or out of the end of a row. The whole screen is dimmed, also the bars. A choice closes it. */
export function PopMenu({ isOpen, onClose, options = [], panel, staysOpen, width = 260, after = 0, hasTabs, row }: Props) {
  const { t } = useTranslation();
  const c = useColors();
  const dock = useTabsBottom() + (hasTabs ? TAB_BAR_HEIGHT + BAR_GAP : 0);
  const atRow = usePlaceAt(row, width, panel?.height ?? tallOf(options.length));
  useBackButton(isOpen, onClose);
  /** From the button to the right side. The menu grows from above its middle. */
  const beside = after * (BAR_HEIGHT + BAR_GAP);
  const place = atRow?.place ?? { right: FLOAT, bottom: dock + BAR_HEIGHT + BAR_GAP, transformOrigin: [width - BAR_HEIGHT / 2 - beside, '100%', 0] };
  const rows = panel ? <PanelGlass {...panel} /> : <OptionRows options={options.map((option) => ({ ...option, onPress: () => { if (!staysOpen) onClose(); option.onPress?.(); } }))} />;
  const menu = (
    <Animated.View entering={grow} exiting={shrink} style={[{ position: 'absolute', width }, place]}>
      {atRow?.room === undefined ? rows : <ScrollView style={{ maxHeight: atRow.room }} showsVerticalScrollIndicator={false}>{rows}</ScrollView>}
    </Animated.View>
  );
  return (
    <Portal>
      {isOpen && (
        <View accessibilityViewIsModal onAccessibilityEscape={onClose} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          <Animated.View pointerEvents="box-none" entering={appear} exiting={vanish} style={StyleSheet.absoluteFill}>
            {row ? <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={onClose} style={{ flex: 1, backgroundColor: c.scrim }} /> : <AroundButton hasTabs={hasTabs} right={FLOAT + beside} bottom={dock} onPress={onClose} />}
          </Animated.View>
          {row ? menu : <OnKeyboard bottom={dock} style={StyleSheet.absoluteFill}>{menu}</OnKeyboard>}
        </View>
      )}
    </Portal>
  );
}

function PanelGlass({ height, content }: Panel) {
  const c = useColors();
  return (
    <Glass tint={c.menu} edge={c.cardOutline} style={[s.panel, { height }]}>
      <View style={[StyleSheet.absoluteFill, s.panel, { backgroundColor: c.menuCover }]} />
      {content}
    </Glass>
  );
}

/** Right under the row, or above it when there is no room. `room` is only for too many options for either side, which then move inside the menu. */
function usePlaceAt(row: Place | undefined, wide: number, tall: number) {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const bottom = useBottomInset();
  if (!row) return;
  const under = row.y + row.height + BESIDE;
  const above = row.y - BESIDE - (top + EDGE);
  const below = height - Math.max(bottom, EDGE) - under;
  const most = Math.max(above, below);
  const isAbove = tall > below && above > below;
  /** The middle of a button in the menu. A row begins further to the left than the menu, so its end counts. */
  const middle = row.x + row.width / 2 - (width - MARGIN - wide);
  const from = middle > wide / 2 ? middle : wide;
  return {
    place: isAbove ? { right: MARGIN, bottom: height - row.y + BESIDE, transformOrigin: [from, '100%', 0] } : { right: MARGIN, top: under, transformOrigin: [from, 0, 0] },
    room: tall > most ? most : undefined,
  };
}

/** The tabs are dimmed here, and the screen above them by its `Dock`, under the button that opened the menu. That one can still be touched. */
function AroundButton({ hasTabs, right, bottom, onPress }: { hasTabs?: boolean; right: number; bottom: number; onPress: () => void }) {
  const { t } = useTranslation();
  const c = useColors();
  const tabs = useDimHeight();
  const setIsDimmed = useSetAtom(isDockDimmedAtom);
  useEffect(() => {
    setIsDimmed(true);
    return () => setIsDimmed(false);
  }, [setIsDimmed]);
  const sides = [
    { top: -1000, left: 0, right: 0, bottom: bottom + BAR_HEIGHT },
    { left: 0, right: right + BAR_HEIGHT, bottom, height: BAR_HEIGHT },
    { right: 0, width: right, bottom, height: BAR_HEIGHT },
    { left: 0, right: 0, bottom: 0, height: bottom },
  ];
  return (
    <>
      {hasTabs && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: tabs, backgroundColor: c.scrim }} />}
      <OnKeyboard bottom={bottom} style={StyleSheet.absoluteFill}>
        {sides.map((side, at) => <Pressable key={at} accessible={at === 0} accessibilityRole="button" accessibilityLabel={t('close')} onPress={onPress} style={[{ position: 'absolute' }, side]} />)}
      </OnKeyboard>
    </>
  );
}

const s = StyleSheet.create({
  panel: { borderRadius: CARD_RADIUS, borderCurve: 'continuous', justifyContent: 'center' },
});
