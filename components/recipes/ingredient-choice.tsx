import { type Ref, useState } from 'react';
import { Pressable, StyleSheet, View, type ViewInstance } from 'react-native';
import Animated from 'react-native-reanimated';
import { Text } from '@/components/native/text';
import { useIngredientAmount } from '@/components/recipes/ingredient-amount';
import { Pill } from '@/components/ui/pill';
import { MARGIN } from '@/constants/design';
import { check, outCss } from '@/constants/motion';
import type { ProductAmount } from '@/data/recipes';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

/** The circle is seen full before the rows close to the chosen one. */
const SEEN = 220;

type Props = { ref?: Ref<ViewInstance>; options: ProductAmount[]; onChoose: (option: ProductAmount) => void };

/** The recipe says "butter or oil", and somebody has to say which one it will be. */
export function IngredientChoice({ ref, options, onChoose }: Props) {
  const c = useColors();
  const write = useIngredientAmount();
  const [chosen, setChosen] = useState<number>();
  const choose = (index: number) => {
    if (chosen !== undefined) return;
    haptics.select();
    setChosen(index);
    setTimeout(() => onChoose(options[index]!), SEEN);
  };
  return (
    <View ref={ref} accessibilityRole="radiogroup" collapsable={false} style={[s.card, { backgroundColor: c.card, borderColor: c.accentIcon }]}>
      {options.map((option, index) => {
        const name = option.label ?? option.name;
        const amount = write(option);
        const isChosen = index === chosen;
        return (
          <Pressable
            key={`${option.name} ${option.label}`}
            accessibilityRole="radio"
            accessibilityLabel={[name, amount].filter(Boolean).join(', ')}
            accessibilityState={{ checked: isChosen }}
            onPress={() => choose(index)}
            style={({ pressed }) => [s.option, index > 0 && { borderTopWidth: 1, borderColor: c.divider }, (pressed || isChosen) && { backgroundColor: c.pressed }]}
          >
            <Animated.View
              style={[
                s.circle,
                { transitionProperty: ['borderWidth', 'borderColor'], transitionDuration: check.duration, transitionTimingFunction: outCss },
                { borderWidth: isChosen ? 8 : 2, borderColor: isChosen ? c.active : c.onSurfaceFaint },
              ]}
            />
            <Text variant="headline" style={s.name}>{name}</Text>
            <Pill amount={amount} />
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  // A bit wider than the other rows, so that the names stay close to the same line.
  card: { marginHorizontal: MARGIN - 6, marginVertical: 10, borderWidth: 1.5, borderRadius: 22, borderCurve: 'continuous', overflow: 'hidden' },
  option: { minHeight: 52, paddingVertical: 8, paddingLeft: 14, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  circle: { width: 24, height: 24, borderRadius: 12 },
  name: { flex: 1 },
});
