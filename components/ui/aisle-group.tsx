import type { ComponentProps, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { MovingView } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { AISLE, AisleIcon } from '@/components/ui/aisle-icon';
import { CARD_SPACE, MARK } from '@/constants/design';
import { useCard, useColors } from '@/hooks/use-styles';

type Props = Omit<ComponentProps<typeof MovingView>, 'style' | 'children'> & {
  /** Missing when the names could not be fetched. */
  aisle?: { id: string; name: string };
  /** With something to tick before each name. */
  hasCircles?: boolean;
  headStyle?: ComponentProps<typeof Animated.View>['style'];
  children: ReactNode;
};

/** The card of one aisle with its things, the same on the List and at home. */
export function AisleGroup({ aisle, hasCircles, headStyle, children, ...props }: Props) {
  const card = useCard();
  return (
    <MovingView {...props} style={[s.card, card, !aisle && s.nameless]}>
      {aisle && (
        <Animated.View style={[s.head, hasCircles && s.overCircles, headStyle]}>
          <AisleIcon aisle={aisle.id} />
          <Text accessibilityRole="header" variant="headline" color="onSurfaceMuted" numberOfLines={2} style={s.name}>{aisle.name}</Text>
        </Animated.View>
      )}
      {children}
    </MovingView>
  );
}

/** Cards of two aisles, in the places where they will be. */
export function AisleSkeleton({ hasCircles }: Pick<Props, 'hasCircles'>) {
  const { t } = useTranslation('common');
  const c = useColors();
  const card = useCard();
  const ink = { backgroundColor: c.control };
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t('loading')} style={s.cards}>
      {[3, 4].map((count) => (
        <View key={count} style={[s.card, card]}>
          <View style={[s.head, hasCircles && s.overCircles]}>
            <View style={[s.tile, ink]} />
            <View style={[s.title, ink]} />
          </View>
          {[58, 42, 70, 50].slice(0, count).map((width) => (
            <View key={width} style={s.bone}>
              {hasCircles && <View style={[s.circle, ink]} />}
              <View style={s.name}><View style={[s.line, ink, { width: `${width}%` }]} /></View>
              <View style={[s.amount, ink]} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  cards: { gap: CARD_SPACE },
  card: { borderWidth: 1, borderRadius: 24, borderCurve: 'continuous', overflow: 'hidden', paddingTop: 14, paddingBottom: 8 },
  nameless: { paddingTop: 8 },
  head: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, marginBottom: 4 },
  // The tile is above the middle of the circles, and the name above the names.
  overCircles: { paddingLeft: 12 },
  name: { flex: 1 },
  tile: { width: AISLE, height: AISLE, borderRadius: 10 },
  title: { width: 96, height: 11, borderRadius: 5 },
  bone: { height: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  circle: { width: MARK, height: MARK, borderRadius: MARK / 2, marginHorizontal: (24 - MARK) / 2 },
  amount: { width: 60, height: 28, borderRadius: 14 },
  line: { height: 14, borderRadius: 7 },
});
