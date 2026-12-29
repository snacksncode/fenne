import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { CARD_RADIUS, CARD_SPACE } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';

const Waiting = ({ children }: { children: ReactNode }) => (
  <View accessible accessibilityRole="progressbar" accessibilityLabel={useTranslation('common').t('loading')}>{children}</View>
);

/** The cards of recipes that are still being fetched, in their two columns. */
export function CardsSkeleton() {
  const c = useColors();
  const { height } = useWindowDimensions();
  return (
    <Waiting>
      <View style={[s.columns, { height: height * 0.7 }]}>
        {COLUMNS.map((cards, column) => (
          <View key={column} style={s.column}>
            {cards.map((card, index) => (
              <View key={index} style={[s.card, { height: card, backgroundColor: c.card }]}>
                <View style={{ width: `${80 - index * 15}%`, height: 14, borderRadius: 7, backgroundColor: c.control }} />
              </View>
            ))}
          </View>
        ))}
      </View>
    </Waiting>
  );
}

/** An ingredient and its amount. */
function Line({ width }: { width: number }) {
  const c = useColors();
  return (
    <View style={[s.line, { borderColor: c.divider }]}>
      <View style={{ width: `${width}%`, height: 14, borderRadius: 7, backgroundColor: c.control }} />
      <View style={{ width: 60, height: 28, borderRadius: 14, backgroundColor: c.control }} />
    </View>
  );
}

/** Ingredients that are still being fetched. */
export const LinesSkeleton = () => (
  <Waiting><View style={{ paddingTop: 24 }}>{[52, 40, 60, 44, 56, 36].map((width) => <Line key={width} width={width} />)}</View></Waiting>
);

const COLUMNS = [[196, 148, 232, 170], [148, 220, 164, 196]];
const s = StyleSheet.create({
  line: { height: 52, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  columns: { flexDirection: 'row', gap: CARD_SPACE, overflow: 'hidden' },
  column: { flex: 1, gap: CARD_SPACE },
  card: { justifyContent: 'flex-end', padding: 16, borderRadius: CARD_RADIUS, borderCurve: 'continuous' },
});
