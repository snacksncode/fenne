import { ScrollView, StyleSheet } from 'react-native';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { AisleIcon } from '@/components/ui/aisle-icon';
import { OTHER } from '@/constants/aisles';
import { BUTTON_GAP } from '@/constants/design';
import { useAisles } from '@/hooks/use-aisles';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

/** Where a new product stands in the shop, in one line that is moved sideways. It can stay without an aisle. */
export function AisleStrip({ chosen, onChoose }: { chosen: string; onChoose: (aisle: string) => void }) {
  const c = useColors();
  return (
    <ScrollView accessibilityRole="radiogroup" horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} style={s.strip} contentContainerStyle={s.inside}>
      {useAisles().filter(({ id }) => id !== OTHER).map(({ id, name }) => {
        const isChosen = id === chosen;
        return (
          <GlassTouch
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: isChosen }}
            accessibilityLabel={name}
            onPress={() => {
              haptics.select();
              onChoose(isChosen ? OTHER : id);
            }}
            tint={isChosen ? c.selected : c.card}
            edge={isChosen ? c.selected : c.cardOutline}
            style={s.aisle}
          >
            <AisleIcon aisle={id} />
            <Text variant="section" maxFontSizeMultiplier={1.4} style={{ color: isChosen ? c.onSelected : c.onSurface }}>{name}</Text>
          </GlassTouch>
        );
      })}
    </ScrollView>
  );
}

/** What grows under the finger is not cut off. */
const ROOM = 8;
const s = StyleSheet.create({
  // To the edges of the card.
  strip: { marginHorizontal: -16, marginVertical: -ROOM },
  inside: { gap: BUTTON_GAP, paddingHorizontal: 16, paddingVertical: ROOM },
  aisle: { minHeight: 44, borderRadius: 16, borderCurve: 'continuous', flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6, paddingRight: 14 },
});
