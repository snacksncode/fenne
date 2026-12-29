import { CircleHelp } from 'lucide-react-native';
import { type ReactElement, type Ref, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ViewInstance } from 'react-native';
import { MovingView } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { type EditedIngredient, isUndecided } from '@/components/recipes/edited-recipe';
import { useIngredientAmount } from '@/components/recipes/ingredient-amount';
import { IngredientChoice } from '@/components/recipes/ingredient-choice';
import { Pill } from '@/components/ui/pill';
import { MARGIN } from '@/constants/design';
import { appear, bubblesUp } from '@/constants/motion';
import type { ProductAmount } from '@/data/recipes';
import { useColors } from '@/hooks/use-styles';

type Props = {
  ingredient: EditedIngredient;
  /** What the row is dragged by. */
  handle: ReactElement;
  onOpen: () => void;
  /** Of the choice, as long as there is one. */
  choice?: Ref<ViewInstance>;
  onChoose: (option: ProductAmount) => void;
};

/** An ingredient in the form: one that opens to be changed, or a few to choose from. */
export function IngredientLine({ ingredient, handle, onOpen, choice, onChoose }: Props) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const write = useIngredientAmount();
  // The chosen one comes in the place of the others. Every other row is simply there.
  const [wasChoice] = useState(() => isUndecided(ingredient));
  if (isUndecided(ingredient)) return <IngredientChoice ref={choice} options={[ingredient, ...ingredient.alternatives!]} onChoose={onChoose} />;

  const name = (ingredient.label ?? ingredient.name).trim();
  const amount = write(ingredient);
  const spoken = [name, amount].filter(Boolean).join(', ');
  return (
    <View style={{ backgroundColor: c.page }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={ingredient.uncertain ? t('uncertain', { name: spoken }) : spoken}
        onPress={onOpen}
        style={({ pressed }) => [s.row, pressed && { backgroundColor: c.pressed }]}
      >
        <MovingView entering={wasChoice ? appear : undefined} style={s.name}>
          <Text variant="headline" style={{ flexShrink: 1 }}>{name}</Text>
          {ingredient.uncertain && <CircleHelp size={18} color={c.accentIcon} strokeWidth={2.2} />}
        </MovingView>
        {/* The whole row is one button, and what it opens begins with the amount. */}
        <MovingView entering={wasChoice ? bubblesUp : undefined}><Pill canChange amount={amount} /></MovingView>
      </Pressable>
      <View style={[s.line, { backgroundColor: c.divider }]} />
      {handle}
    </View>
  );
}

const s = StyleSheet.create({
  // On the right there is room for what the row is dragged by. The amount goes under a name that needs the whole row.
  row: { minHeight: 52, paddingVertical: 10, paddingLeft: MARGIN, paddingRight: 72, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', columnGap: 16, rowGap: 6 },
  name: { flexGrow: 1, flexShrink: 1, flexBasis: '50%', flexDirection: 'row', alignItems: 'center', gap: 8 },
  line: { position: 'absolute', left: MARGIN, right: MARGIN, bottom: 0, height: 1 },
});
