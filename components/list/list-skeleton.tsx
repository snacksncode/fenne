import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { MARK } from '@/constants/design';
import { useCard, useColors } from '@/hooks/use-styles';

/** Cards of two aisles, in the places where they will be. */
export function ListSkeleton() {
  const { t } = useTranslation('common');
  const c = useColors();
  const card = useCard();
  const ink = { backgroundColor: c.control };
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t('loading')} style={s.cards}>
      {[3, 4].map((count) => (
        <View key={count} style={[s.card, card]}>
          <View style={s.head}>
            <View style={[s.tile, ink]} />
            <View style={[s.title, ink]} />
          </View>
          {[58, 42, 70, 50].slice(0, count).map((width) => (
            <View key={width} style={s.row}>
              <View style={[s.circle, ink]} />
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
  cards: { gap: 12 },
  card: { borderWidth: 1, borderRadius: 24, borderCurve: 'continuous', paddingTop: 14, paddingBottom: 8, paddingLeft: 12, paddingRight: 16 },
  head: { height: 36, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  tile: { width: 32, height: 32, borderRadius: 10 },
  title: { width: 96, height: 11, borderRadius: 5 },
  row: { height: 52, flexDirection: 'row', alignItems: 'center', gap: 12 },
  circle: { width: MARK, height: MARK, borderRadius: MARK / 2, marginHorizontal: (24 - MARK) / 2 },
  name: { flex: 1 },
  amount: { width: 60, height: 28, borderRadius: 14 },
  line: { height: 14, borderRadius: 7 },
});
