import { Plus } from 'lucide-react-native';
import { type ReactElement, type Ref, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, TextInput, type TextInputInstance, View, type ViewInstance } from 'react-native';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import type { AnimatedRef } from 'react-native-reanimated';
import { MovingView } from '@/components/native/moving-view';
import { Glass } from '@/components/native/glass';
import { MOST, Text } from '@/components/native/text';
import { type EditedIngredient, type IngredientHeading, type IngredientRow, isIngredient, isUndecided } from '@/components/recipes/edited-recipe';
import { Growing } from '@/components/recipes/form-parts';
import { FoundProduct } from '@/components/recipes/found-product';
import { useIngredientAmount } from '@/components/recipes/ingredient-amount';
import { IngredientLine } from '@/components/recipes/ingredient-line';
import { MovableRows } from '@/components/recipes/movable-rows';
import type { Suggestion } from '@/components/recipes/written-ingredient';
import { inField, MARGIN, type } from '@/constants/design';
import { bubblesAway, bubblesUp } from '@/constants/motion';
import type { ProductAmount } from '@/data/recipes';
import { useColors } from '@/hooks/use-styles';
import { caret } from '@/lib/caret';
import type { DraftIngredient } from '@/lib/recipe-draft';

type Props = {
  scroll: AnimatedRef<KeyboardAwareScrollViewRef>;
  rows: IngredientRow[];
  onChange: (rows: IngredientRow[]) => void;
  onRename: (key: string, heading: string) => void;
  onOpen: (ingredient: EditedIngredient) => void;
  /** Of the first ingredient that still has a few to choose from. */
  choice: Ref<ViewInstance>;
  onDecide: (key: string, option: ProductAmount) => void;
  /** What is being written in the last row, and what it can be. The key on the keyboard takes the first one. */
  adding: string;
  suggestions: Suggestion[];
  onWrite: (text: string) => void;
  onAdd: () => void;
  onChoose: (suggestion: Suggestion) => void;
};

export function IngredientsEditor({ scroll, rows, onChange, onRename, onOpen, choice, onDecide, adding, suggestions, onWrite, onAdd, onChoose }: Props) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const write = useIngredientAmount();
  const field = useRef<TextInputInstance>(null);
  const firstChoice = rows.filter(isIngredient).find(isUndecided);
  const written = suggestions[0] && write(suggestions[0].ingredient);
  return (
    <>
      <MovableRows scroll={scroll} rows={rows} nameOf={nameOf} onArrange={onChange}>
        {(item, index, handle) => {
          if (!isIngredient(item))
            return <PartHeading heading={item.heading} isFirst={index === 0} handle={handle} onRename={(heading) => onRename(item.key, heading)} onRemove={() => onChange(rows.filter(({ key }) => key !== item.key))} />;
          return (
            <IngredientLine
              ingredient={item}
              handle={handle}
              onOpen={() => onOpen(item)}
              choice={item === firstChoice ? choice : undefined}
              onChoose={(option) => onDecide(item.key, option)}
            />
          );
        }}
      </MovableRows>
      {/* It moves down with every new ingredient, so it has to be put back above the keyboard. */}
      <Pressable accessible={false} onPress={() => field.current?.focus()} onLayout={() => field.current?.isFocused() && scroll.current?.assureFocusedInputVisible()} style={s.add}>
        <Plus size={20} color={c.accentIcon} strokeWidth={2.2} />
        <TextInput
          ref={field}
          accessibilityLabel={t('ingredient_add')}
          maxFontSizeMultiplier={MOST.headline}
          onBlur={onAdd}
          onChangeText={onWrite}
          onSubmitEditing={() => (adding.trim() ? onAdd() : Keyboard.dismiss())}
          placeholder={t('ingredient_add')}
          placeholderTextColor={c.onSurfaceMuted}
          returnKeyType="default"
          {...caret(c.active)}
          submitBehavior="submit"
          style={[inField(type.headline), s.field, { color: c.onSurface }]}
          value={adding}
        />
        {!!written && (
          <MovingView entering={bubblesUp} exiting={bubblesAway}><Glass tint={c.pill} edge={c.pillOutline} style={s.token}>
            <Text variant="section" color="onPill" numberOfLines={1} maxFontSizeMultiplier={1.6}>{written}</Text>
          </Glass></MovingView>
        )}
      </Pressable>
      {/* They come with every letter, so they are simply there. */}
      {suggestions.map((one) => <FoundProduct key={`${one.option.id} ${one.option.name}`} {...one} query={adding} onPress={() => onChoose(one)} />)}
    </>
  );
}

const nameOf = (row: IngredientRow | DraftIngredient) => ('heading' in row ? row.heading : (row.label ?? row.name).trim());

type PartHeadingProps = Omit<IngredientHeading, 'key'> & { isFirst: boolean; handle: ReactElement; onRename: (heading: string) => void; onRemove: () => void };

/** Without a name it goes away, and its ingredients belong to the part above. */
function PartHeading({ heading, isFirst, handle, onRename, onRemove }: PartHeadingProps) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  return (
    <View style={[s.part, !isFirst && s.next, { backgroundColor: c.page }]}>
      <Growing
        accessibilityLabel={t('ingredients_part')}
        placeholder={t('ingredients_part')}
        onBlur={() => !heading.trim() && onRemove()}
        onChangeText={onRename}
        returnKeyType="default"
        submitBehavior="blurAndSubmit"
        value={heading}
        variant="date"
      />
      {handle}
    </View>
  );
}

const s = StyleSheet.create({
  part: { minHeight: 48, paddingLeft: MARGIN, paddingRight: 72, justifyContent: 'center' },
  next: { marginTop: 16 },
  // Under the heading: its sign and its first letter are one under the other.
  add: { minHeight: 52, paddingHorizontal: MARGIN, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 8 },
  field: { flex: 1, minHeight: 44, padding: 0 },
  token: { minHeight: 28, borderRadius: 14, paddingVertical: 2, paddingHorizontal: 10, justifyContent: 'center' },
});
