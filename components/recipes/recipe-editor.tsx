import { useRouter } from 'expo-router';
import { Camera, Plus, RotateCcw } from 'lucide-react-native';
import { nanoid } from 'nanoid/non-secure';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput, View, type TextInputInstance } from 'react-native';
import type { EnrichedTextInputInstance } from 'react-native-enriched-html';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { capitalize } from 'remeda';
import { useAttempt } from '@/components/products/use-changes';
import { IngredientsEditor, type EditedIngredient } from '@/components/recipes/ingredients-editor';
import { NotesEditor, NotesToolbar, type NotesFormat } from '@/components/recipes/notes-editor';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { savedPhoto, useChoosePhoto, useSavePhoto } from '@/components/recipes/use-photo';
import { Button } from '@/components/ui/button';
import { ListRow } from '@/components/ui/list-row';
import { Screen } from '@/components/ui/screen';
import { Segmented } from '@/components/ui/segmented';
import { SwitchRow } from '@/components/ui/setting-row';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Touchable } from '@/components/ui/touchable';
import { GUTTER, radius } from '@/constants/layout';
import { CATEGORIES } from '@/data/meals';
import { useCreateRecipe, useUpdateRecipe, type RecipeDTO } from '@/data/recipes';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { showMessage } from '@/lib/message';
import { recipeInput, useRecipeDraft, type RecipeDraft } from '@/lib/recipe-draft';
import { useSheets } from '@/lib/sheet-context';
import { isHtmlEmpty } from '@/utils/is-html-empty';

type Draft = Omit<RecipeDraft, 'ingredients'> & { ingredients: EditedIngredient[] };

const withKeys = (draft: RecipeDraft): Draft => ({
  ...draft,
  ingredients: draft.ingredients.map((ingredient) => ({ key: nanoid(), ...ingredient })),
});

const draftOf = ({ id: _, photo_id: __, ingredients, ...recipe }: RecipeDTO): RecipeDraft => ({
  ...recipe,
  ingredients: ingredients.map(({ product, label, quantity, unit }) => ({
    product_id: product.id, name: product.name, label, quantity, unit,
  })),
});

type Props = {
  /** The one to change. Without it, a new one. */
  recipe?: RecipeDTO;
  /** What a new recipe starts with. */
  name?: string;
};

/** A new or a saved recipe. What was not saved waits on the phone, so leaving the screen loses nothing. */
export function RecipeEditor({ recipe, name = '' }: Props) {
  const { t } = useTranslation('recipes');
  const [original] = useState(() => withKeys(recipe ? draftOf(recipe) : { name, ingredients: [] }));
  const { saved, save, discard } = useRecipeDraft(recipe?.id);
  // Reading the draft takes a moment, too short for anything to show up.
  if (saved === undefined) {
    return (
      <Screen leave="close" title={t(recipe ? 'edit' : 'new')} titleStyle="hidden">
        {null}
      </Screen>
    );
  }
  return (
    <Editor
      recipe={recipe}
      original={original}
      opened={saved ? withKeys(saved) : original}
      onChange={(draft) => (draft === original ? discard() : save(draft))}
      onSaved={discard}
    />
  );
}

type EditorProps = {
  recipe?: RecipeDTO;
  original: Draft;
  opened: Draft;
  onChange: (draft: Draft) => void;
  onSaved: () => void;
};

function Editor({ recipe, original, opened, onChange, onSaved }: EditorProps) {
  const { t } = useTranslation(['recipes', 'meals']);
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { present } = useSheets();
  const choosePhoto = useChoosePhoto();
  const savePhoto = useSavePhoto();
  const attempt = useAttempt();
  const { mutateAsync: create } = useCreateRecipe();
  const { mutateAsync: update } = useUpdateRecipe();

  const [draft, setDraft] = useState(opened);
  const [isRestored, setIsRestored] = useState(opened !== original);
  const [isNameMissing, setIsNameMissing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isWriting, setIsWriting] = useState(false);
  const [format, setFormat] = useState<NotesFormat | null>(null);
  const nameInput = useRef<TextInputInstance>(null);
  const notes = useRef<EnrichedTextInputInstance>(null);

  const keep = useEffectEvent(onChange);
  useEffect(() => keep(draft), [draft]);

  const change = (changes: Partial<Draft>) => setDraft((current) => ({ ...current, ...changes }));
  const changeIngredients = (next: (ingredients: EditedIngredient[]) => EditedIngredient[]) =>
    setDraft((current) => ({ ...current, ingredients: next(current.ingredients) }));

  const removeIngredient = (ingredient: EditedIngredient) => {
    const index = draft.ingredients.indexOf(ingredient);
    changeIngredients((all) => all.filter(({ key }) => key !== ingredient.key));
    showMessage({
      text: t('ingredient_removed', { name: ingredient.label ?? ingredient.name }),
      undo: () => changeIngredients((all) => all.toSpliced(index, 0, ingredient)),
    });
  };
  const addIngredients = () =>
    void present('recipe-ingredient', {
      data: {
        onSave: (added) => changeIngredients((all) => [...all, { ...added, key: nanoid() }]),
      },
    });
  const editIngredient = (ingredient: EditedIngredient) =>
    void present('recipe-ingredient', {
      data: {
        ingredient,
        onSave: (changed) =>
          changeIngredients((all) => all.map((other) => (other.key === ingredient.key ? { ...other, ...changed } : other))),
        onRemove: () => removeIngredient(ingredient),
      },
    });

  const startOver = (next: Draft) => {
    setDraft(next);
    setIsRestored(next !== original);
    notes.current?.setValue(next.notes ?? '');
  };
  const changePhoto = async () => {
    const photo = await choosePhoto(hasPhoto);
    // Deleting the photo of a recipe that has none changes nothing.
    if (photo !== undefined) change({ photo: photo ?? (recipe?.photo_id ? null : undefined) });
  };

  const save = async () => {
    if (!draft.name.trim()) {
      haptics.refuse();
      setIsNameMissing(true);
      return nameInput.current?.focus();
    }
    setIsSaving(true);
    await attempt(async () => {
      const input = recipeInput({
        ...draft,
        name: draft.name.trim(),
        notes: isHtmlEmpty(draft.notes ?? '') ? null : draft.notes,
        reminder_text: draft.reminder_text?.trim() || null,
      });
      const { photo } = draft;
      const previousPhoto = recipe && photo !== undefined ? await savedPhoto(recipe) : null;
      const { id } = recipe ? await update({ id: recipe.id, ...input }) : await create(input);
      onSaved();

      let isPhotoSaved = true;
      if (photo !== undefined) await savePhoto(id, photo).catch(() => (isPhotoSaved = false));
      const path = `/recipe/${id}`;
      if (!isPhotoSaved) showMessage({ text: t('photo_failed'), path });
      else if (recipe) {
        showMessage({
          text: t('changed'),
          path,
          undo: async () => {
            await update({ id, ...recipeInput(draftOf(recipe)) });
            if (photo !== undefined) await savePhoto(id, previousPhoto);
          },
        });
      }
      router.dismissTo({ pathname: '/recipe/[id]', params: { id } });
    });
    setIsSaving(false);
  };

  const hasPhoto = draft.photo === undefined ? !!recipe?.photo_id : !!draft.photo;
  const mealTypes = draft.meal_types ?? [];
  return (
    <Screen
      leave="close"
      title={draft.name || t('new')}
      titleStyle="hidden"
      right={<Button title={t('save')} isLoading={isSaving} onPress={() => void save()} style={styles.save} />}
      dock={isWriting && format && <NotesToolbar editor={notes} format={format} bottom={bottom} />}
    >
      {({ ref, contentContainerStyle, ...scroll }) => (
        <KeyboardAwareScrollView
          {...scroll}
          ref={ref}
          bottomOffset={90}
          keyboardDismissMode="interactive"
          contentContainerStyle={contentContainerStyle}
        >
          <View style={styles.part}>
            {isRestored && (
              <Button
                variant="secondary"
                icon={RotateCcw}
                title={t(recipe ? 'discard' : 'start_over')}
                onPress={() => {
                  startOver(original);
                  showMessage({ text: t('discarded'), undo: () => startOver(draft) });
                }}
                style={styles.start}
              />
            )}
            <TextInput
              ref={nameInput}
              accessibilityLabel={t('name')}
              placeholder={t('name')}
              placeholderTextColor={isNameMissing ? colors.danger : colors.outline}
              selectionColor={colors.accent}
              value={draft.name}
              onChangeText={(text) => change({ name: text })}
              autoFocus={!draft.name}
              multiline
              scrollEnabled={false}
              submitBehavior="blurAndSubmit"
              returnKeyType="done"
              maxFontSizeMultiplier={1.5}
              style={styles.name}
            />
            {hasPhoto ? (
              <Touchable
                accessibilityLabel={t('photo_change')}
                onPress={() => void changePhoto()}
                style={[styles.photo, styles.start]}
              >
                <RecipePhoto
                  recipe={{ id: recipe?.id ?? 0, photo_id: recipe?.photo_id ?? null }}
                  local={draft.photo}
                  style={styles.photo}
                />
              </Touchable>
            ) : (
              <Button
                variant="secondary"
                icon={Camera}
                title={t('photo_add')}
                onPress={() => void changePhoto()}
                style={styles.start}
              />
            )}
          </View>

          <Text variant="section" accessibilityRole="header" style={styles.header}>
            {t('ingredients')}
          </Text>
          <IngredientsEditor
            ingredients={draft.ingredients}
            onEdit={editIngredient}
            onRemove={removeIngredient}
            onReorder={(ingredients) => change({ ingredients })}
          />
          <View style={styles.part}>
            <Button
              variant="secondary"
              icon={Plus}
              title={t('ingredient_add')}
              onPress={addIngredients}
              style={styles.start}
            />
          </View>

          <Text variant="section" accessibilityRole="header" style={styles.header}>
            {t('preparation')}
          </Text>
          <View style={styles.part}>
            <NotesEditor
              ref={notes}
              initialHtml={opened.notes ?? ''}
              onChange={(html) => change({ notes: html })}
              onWriting={setIsWriting}
              onFormat={setFormat}
            />
          </View>

          <Text variant="section" accessibilityRole="header" style={styles.header}>
            {t('time')}
          </Text>
          <View style={styles.part}>
            <Segmented
              options={(['quick', 'normal', 'long'] as const).map((value) => ({ value, label: capitalize(t(`effort.${value}`)) }))}
              value={draft.effort ?? 'normal'}
              onChange={(effort) => change({ effort })}
            />
          </View>

          <Text variant="section" accessibilityRole="header" style={styles.header}>
            {t('meals')}
          </Text>
          {CATEGORIES.map((category) => {
            const isChecked = mealTypes.includes(category);
            return (
              <ListRow
                key={category}
                name={capitalize(t(`meals:categories.${category}`))}
                check={{ isChecked }}
                onPress={() =>
                  change({ meal_types: isChecked ? mealTypes.filter((other) => other !== category) : [...mealTypes, category] })
                }
              />
            );
          })}

          <View style={[styles.part, styles.header]}>
            <TextField
              label={t('reminder')}
              placeholder={t('reminder_example')}
              value={draft.reminder_text ?? ''}
              onChangeText={(text) => change({ reminder_text: text })}
              returnKeyType="done"
            />
            <SwitchRow label={t('suggest')} value={draft.suggest ?? true} onChange={(suggest) => change({ suggest })} />
          </View>
        </KeyboardAwareScrollView>
      )}
    </Screen>
  );
}

const useStyles = createStyles((colors) => ({
  save: { minHeight: 48, paddingVertical: 4 },
  part: { gap: 14, paddingHorizontal: GUTTER },
  start: { alignSelf: 'flex-start' },
  name: { padding: 0, fontFamily: 'Satoshi-Black', fontSize: 38, letterSpacing: -1.2, color: colors.text },
  photo: { width: 140, height: 140, borderRadius: radius.card },
  header: { paddingHorizontal: GUTTER, paddingTop: 32, paddingBottom: 10 },
}));
