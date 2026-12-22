import { useColorScheme, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SystemIcon } from '@/components/native/system-icon';
import { aisleColors } from '@/constants/colors';

type SymbolSource = Exclude<Parameters<typeof SystemIcon>[0]['of'], string>;

/** By the ids of the catalogue. */
const aisleSymbols: Record<string, SymbolSource> = {
  'warzywa-i-owoce': { ios: 'carrot.fill', android: 'nutrition' },
  ryby: { ios: 'fish.fill', android: 'set_meal' },
  mrozonki: { ios: 'snowflake', android: 'ac_unit' },
  przyprawy: { ios: 'leaf.fill', android: 'eco' },
  'do-pieczenia': { ios: 'birthday.cake.fill', android: 'cake' },
  przekaski: { ios: 'popcorn.fill', android: 'fastfood' },
  napoje: { ios: 'waterbottle.fill', android: 'water_bottle' },
  chemia: { ios: 'bubbles.and.sparkles.fill', android: 'cleaning_services' },
  higiena: { ios: 'shower.fill', android: 'shower' },
  'dla-zwierzat': { ios: 'pawprint.fill', android: 'pets' },
  inne: { ios: 'basket.fill', android: 'shopping_basket' },
};

/** The system has no symbols for these. Drawn like its filled ones, on a grid of 24. */
const drawings: Record<string, string> = {
  // A loaf with cuts.
  pieczywo:
    'M7.2 4.5h9.6a4.7 4.7 0 0 1 2.7 8.5v4.8a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V13a4.7 4.7 0 0 1 2.7-8.5ZM9 8.2a1 1 0 0 0-1 1v2.6a1 1 0 1 0 2 0V9.200a1 1 0 0 0-1-1Zm3 0a1 1 0 0 0-1 1v2.6a1 1 0 1 0 2 0V9.2a1 1 0 0 0-1-1Zm3 0a1 1 0 0 0-1 1v2.6a1 1 0 1 0 2 0V9.2a1 1 0 0 0-1-1Z',
  // A wedge of cheese.
  'nabial-i-jajka':
    'M14.6 4.300a1.600 1.600 0 0 0-1.100.1L3.900 9.200c-.6.3-.4 1.100.2 1.100h16.600c.4 0 .6-.3.600-.7-.6-2.700-3.300-4.600-6.700-5.300ZM3.500 12h17.800v6.100a1.800 1.800 0 0 1-1.800 1.800H5.300a1.800 1.800 0 0 1-1.800-1.800V12Zm5 2.100a1.900 1.900 0 1 0 0 3.800 1.900 1.900 0 0 0 0-3.800Zm7.300-.4a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600Z',
  // A steak with a bone.
  mieso:
    'M13.200 4c4.700 0 8.300 2.700 8.300 6.500 0 2.900-2 4.700-4.600 5.500-2 .6-2.900 1.200-4 2.300-1.200 1.200-2.700 1.900-4.700 1.900-3.300 0-5.700-2.300-5.700-5.300 0-2.700 1.500-4 2.700-5.700C6.600 7.200 8.400 4 13.200 4Zm1.300 3.700a2.900 2.900 0 1 0 0 5.800 2.900 2.900 0 0 0 0-5.800Zm0 1.800a1.100 1.100 0 1 1 0 2.200 1.100 1.100 0 0 1 0-2.200Z',
  // A can.
  'suche-i-puszki':
    'M12 2.700c4 0 7 1.100 7 2.700s-3 2.700-7 2.700-7-1.100-7-2.700 3-2.700 7-2.700ZM5 8.100c1.600 1 4.100 1.600 7 1.600s5.400-.6 7-1.600v2.600c0 .1-3 1.300-7 1.300s-7-1.200-7-1.300V8.100Zm0 4.500c1.700.8 4.200 1.200 7 1.200s5.300-.4 7-1.200v5.900c0 1.700-3 2.800-7 2.800s-7-1.100-7-2.800v-5.900Z',
  // A bottle of sauce.
  sosy: 'M11 2.500h2c.6 0 1 .4 1 1v1.700h-4V3.500c0-.6.4-1 1-1ZM9.700 6.700h4.600c.1 1.500 2.900 2.700 2.900 5.600v7.200a2 2 0 0 1-2 2H8.800a2 2 0 0 1-2-2v-7.200c0-2.900 2.800-4.100 2.900-5.600Zm-.6 6.500c-.3 0-.6.3-.6.600v3.700c0 .3.3.6.600.6h5.800c.3 0 .6-.3.600-.6v-3.700a.6.600 0 0 0-.6-.6H9.100Z',
};

/** The colorful symbol of an aisle, as in Settings. */
export function AisleTile({ aisle, size = 28 }: { aisle: string; size?: number }) {
  const isDark = useColorScheme() === 'dark';
  const { fontScale } = useWindowDimensions();
  const [background, color] = (aisleColors[aisle] ?? aisleColors.inne)[isDark ? 'dark' : 'light'];
  const side = Math.round(size * Math.min(Math.max(fontScale, 1), 1.6));
  const drawing = drawings[aisle];
  return (
    <View
      style={{
        width: side,
        height: side,
        borderRadius: side / 4,
        borderCurve: 'continuous',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: background,
      }}
    >
      {drawing ? (
        <Svg width={side * 0.68} height={side * 0.68} viewBox="0 0 24 24">
          <Path d={drawing} fill={color} fillRule="evenodd" />
        </Svg>
      ) : (
        <SystemIcon of={aisleSymbols[aisle] ?? aisleSymbols.inne} size={size * 0.62} tint={color} weight="medium" />
      )}
    </View>
  );
}
