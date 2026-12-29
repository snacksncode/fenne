import { House, Snowflake } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/native/text';
import { Bubble } from '@/components/ui/bubble';
import { FREEZER } from '@/constants/aisles';
import { useAisleColors, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

const places = [{ isFreezer: false, name: 'home', Icon: House }, { isFreezer: true, name: 'freezer', Icon: Snowflake }] as const;

export function PlaceSwitch({ isFrozen, onChange }: { isFrozen: boolean; onChange: (isFrozen: boolean) => void }) {
  const { t } = useTranslation('list');
  const c = useColors();
  const ice = useAisleColors(FREEZER);
  return (
    <View accessibilityRole="radiogroup" style={s.places}>
      <Bubble from={isFrozen ? 0.5 : 0} to={isFrozen ? 1 : 0.5} color={isFrozen ? ice.tile : c.marked} style={s.chosen} />
      {places.map(({ isFreezer, name, Icon }) => {
        const isChosen = isFreezer === isFrozen;
        const front = !isChosen ? c.onSurfaceMuted : isFreezer ? ice.name : c.onSurface;
        return (
          <Pressable
            key={name}
            accessibilityRole="radio"
            accessibilityState={{ checked: isChosen }}
            onPress={() => {
              if (isChosen) return;
              haptics.select();
              onChange(isFreezer);
            }}
            style={s.place}
          >
            <Icon size={18} color={front} strokeWidth={2.2} />
            <Text variant="section" numberOfLines={1} maxFontSizeMultiplier={1.5} style={{ color: front }}>{t(`adding.${name}`)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  // No frame of its own, because the card around it has one.
  places: { minHeight: 48, flexDirection: 'row' },
  chosen: { borderRadius: 24 },
  place: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
