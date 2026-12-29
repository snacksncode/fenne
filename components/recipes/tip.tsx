import { Lightbulb } from 'lucide-react-native';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { MOST } from '@/components/native/text';
import { type } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';

/** Next to the first line of a tip, also in large text. */
export function TipIcon() {
  const c = useColors();
  return (
    <View style={[s.icon, { height: type.body.lineHeight * Math.min(useWindowDimensions().fontScale, MOST.body) }]}>
      <Lightbulb size={type.body.fontSize} color={c.onSurfaceMuted} strokeWidth={2.2} />
    </View>
  );
}

const s = StyleSheet.create({
  icon: { justifyContent: 'center' },
});
