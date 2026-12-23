import { usePrefetchQuery } from '@tanstack/react-query';
import { useNavigation, useRouter } from 'expo-router';
import { useSetAtom } from 'jotai';
import { nanoid } from 'nanoid/non-secure';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import type { EnrichedTextInputInstance } from 'react-native-enriched-html';
import { capitalize, isEmptyish } from 'remeda';
import { Field } from '@/components/native/field';
import { Pills } from '@/components/native/pills';
import { Row } from '@/components/native/row';
import { Placed, Section, SectionHeader } from '@/components/native/section';
import { SwitchRow } from '@/components/native/switch-row';
import { SystemIcon } from '@/components/native/system-icon';
import { addingAtom } from '@/components/recipes/adding';
import { FormPage } from '@/components/native/form-page';
import { IngredientsEditor, type EditedIngredient } from '@/components/recipes/ingredients-editor';
import { NotesEditor, NotesToolbar, type NotesFormat } from '@/components/recipes/notes-editor';
import { PhotoField } from '@/components/recipes/photo-field';
import { useChoosePhoto, useSavePhoto } from '@/components/recipes/use-photo';
import { Problem } from '@/components/recipes/problem';
import { useRemoveRecipe } from '@/components/recipes/use-remove-recipe';
import { useSaveRecipe } from '@/components/recipes/use-save-recipe';
import { MARGIN, type } from '@/constants/design';
import { CATEGORIES } from '@/data/meals';
import { catalogQuery, productsQuery } from '@/data/products';
import type { Effort, RecipeDTO } from '@/data/recipes';
import { useDelayed } from '@/hooks/use-delayed';
import { useColors } from '@/hooks/use-styles';
import { errorMessage } from '@/i18n/error-messages';
import { ApiError } from '@/lib/errors';
import { haptics } from '@/lib/haptics';
import { hideMessage, showMessage } from '@/lib/message';
import { changedFields, draftOnTopOf, recipeInput, useRecipeDraft, type RecipeDraft } from '@/lib/recipe-draft';
import { useSheets } from '@/lib/sheet-context';
import { isHtmlEmpty } from '@/utils/is-html-empty';

type Draft = Omit<RecipeDraft, 'ingredients'> & { ingredients: EditedIngredient[] };

const EFFORTS: Effort[] = ['quick', 'normal', 'long'];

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
export function RecipeForm({ recipe, name = '' }: Props) {
  const { t } = useTranslation('recipes');
  // For the units of an ingredient, so that they are there before it is touched.
  usePrefetchQuery(productsQuery);
  usePrefetchQuery(catalogQuery);
  const [original] = useState(() => withKeys(recipe ? draftOf(recipe) : { name, ingredients: [] }));
  const { saved, save, discard } = useRecipeDraft(recipe?.id);
  // Reading the draft takes a moment, too short for anything to show up.
  if (saved === undefined) return <FormPage title={t(recipe ? 'edit' : 'new')}>{null}</FormPage>;
  const opened = saved ? withKeys(recipe ? draftOnTopOf<RecipeDraft>(original, saved) : saved) : original;
  return (
    <Form
      recipe={recipe}
      original={original}
      opened={recipe && !hasChanges(original, opened) ? original : opened}
      onChange={(draft) => (draft === original ? discard() : save({ ...draft, ...(recipe && { base: original }) }))}
      onSaved={discard}
    />
  );
}

const hasChanges = (original: RecipeDraft, draft: RecipeDraft) =>
  draft.photo !== undefined || !isEmptyish(changedFields(recipeInput(original), recipeInput(draft)));

type FormProps = {
  recipe?: RecipeDTO;
  original: Draft;
  opened: Draft;
  /** Ends when the draft is on the phone. */
  onChange: (draft: Draft) => Promise<unknown>;
  onSaved: () => void;
};

function Form({ recipe, original, opened, onChange, onSaved }: FormProps) {
  const { t } = useTranslation(['recipes', 'meals']);
  const colors = useColors();
  const router = useRouter();
  const navigation = useNavigation();
  const { present } = useSheets();
  const startAdding = useSetAtom(addingAtom);
  const choosePhoto = useChoosePhoto();
  const savePhoto = useSavePhoto();
  const remove = useRemoveRecipe();
  const { add, change: saveChanges } = useSaveRecipe();

  const [draft, setDraft] = useState(opened);
  const [isRestored, setIsRestored] = useState(opened !== original);
  const [isWriting, setIsWriting] = useState(false);
  const [format, setFormat] = useState<NotesFormat | null>(null);
  const [saving, setSaving] = useState<'recipe' | 'photo' | null>(null);
  const isSendingLong = useDelayed(saving === 'photo');
  const [isNameMissing, setIsNameMissing] = useState(false);
  const isSaving = useRef(false);
  const isSaved = useRef(false);
  const name = useRef<TextInputInstance>(null);
  const notes = useRef<EnrichedTextInputInstance>(null);

  // A change that comes after saving, such as the last one from the editor of the notes, must not bring the draft back.
  const keep = useEffectEvent(() => void (!isSaved.current && onChange(draft)));
  useEffect(() => keep(), [draft]);

  const change = (changes: Partial<Draft>) => setDraft((current) => ({ ...current, ...changes }));
  const changeIngredients = (next: (ingredients: EditedIngredient[]) => EditedIngredient[]) =>
    setDraft((current) => ({ ...current, ingredients: next(current.ingredients) }));
  const replace = (key: string, changed: Partial<EditedIngredient>) =>
    changeIngredients((all) => all.map((other) => (other.key === key ? { ...other, ...changed } : other)));

  const removeIngredient = ({ key }: EditedIngredient) => changeIngredients((all) => all.filter((other) => other.key !== key));
  const openAdding = () => {
    // Otherwise the keyboard comes back with this screen.
    Keyboard.dismiss();
    router.push('/add-ingredients');
  };
  const addIngredients = () => {
    const before = draft.ingredients;
    startAdding({ onChange: (added) => change({ ingredients: [...before, ...withKeys({ name: '', ingredients: added }).ingredients] }) });
    openAdding();
  };
  const editIngredient = async (ingredient: EditedIngredient) => {
    const result = await present('recipe-ingredient', { data: { ingredient } });
    if (result === 'remove') return removeIngredient(ingredient);
    if (result === 'other-product') {
      startAdding({ isOne: true, onChange: ([{ product_id, name, label }]) => replace(ingredient.key, { product_id, name, label }) });
      return openAdding();
    }
    if (result) replace(ingredient.key, result);
  };

  const previousScreen = () => navigation.getState()?.routes.at(-2)?.name;
  const hasPhoto = draft.photo === undefined ? !!recipe?.photo_id : !!draft.photo;
  const isOnlyNamed = !draft.ingredients.length && isHtmlEmpty(draft.notes ?? '');
  const changePhoto = async () => {
    const photo = await choosePhoto(hasPhoto);
    // Deleting the photo of a recipe that has none changes nothing.
    if (photo !== undefined) change({ photo: photo ?? (recipe?.photo_id ? null : undefined) });
  };
  const mealTypes = draft.meal_types ?? [];
  const isNothingToSave = recipe ? !hasChanges(original, draft) : !draft.name.trim() && isOnlyNamed && !hasPhoto;

  const save = async () => {
    if (isSaving.current) return;
    if (!draft.name.trim()) {
      haptics.refuse();
      setIsNameMissing(true);
      name.current?.focus();
      return;
    }
    isSaving.current = true;
    // The message about a failure would be under it.
    Keyboard.dismiss();
    hideMessage();
    setSaving('recipe');
    try {
      const id = recipe
        ? await saveChanges(recipe.id, original, draft)
        : await add(draft, async (request) => {
            change({ request });
            await onChange({ ...draft, request });
          });
      isSaved.current = true;
      onSaved();
      finish(id, await sendPhoto(id));
    } catch (error) {
      haptics.refuse();
      showMessage({
        text: `${t('save_failed')} ${errorMessage(error as Error, t)}`,
        isOffline: !(error instanceof ApiError),
        stays: true,
      });
    }
    setSaving(null);
    isSaving.current = false;
  };
  /** The recipe is already saved, so nothing here can stop it. Says whether there is something to say about the photo. */
  const sendPhoto = async (id: number) => {
    const { photo } = draft;
    if (photo === undefined) return false;
    setSaving('photo');
    // Where `finish` goes, because there the message has to be seen.
    const previous = previousScreen();
    const path = !previous || previous === '(tabs)' || previous === 'recipe/[id]' ? `/recipe/${id}` : `/${previous}`;
    try {
      await savePhoto({ id, photo_id: recipe?.photo_id ?? null }, photo, path);
      return photo === null;
    } catch {
      showMessage({ text: t('photo_failed'), path, stays: true });
      return true;
    }
  };
  /** Back to where the recipe was opened from, to the Menu that asked for a new one, or to the recipe itself. */
  const finish = (id: number, hasMessage: boolean) => {
    // Closed in the meantime, so the person is already somewhere else.
    if (!navigation.isFocused()) return;
    // The message belongs to the recipe, where the photo can be added again.
    if (previousScreen() !== '(tabs)' || (recipe && !hasMessage)) router.back();
    else router.dismissTo({ pathname: '/recipe/[id]', params: { id } });
  };
  const saveButton = {
    label: t('save'),
    isDisabled: isNothingToSave,
    isSaving: !!saving,
    onPress: () => void save(),
  };

  return (
    <FormPage
      title={t(recipe ? 'edit' : 'new')}
      save={saveButton}
      toolbar={isWriting && !saving && <NotesToolbar editor={notes} format={format} />}
    >
      {/* What is written while it is being sent would be lost. */}
      <View pointerEvents={saving ? 'none' : 'auto'}>
        {isRestored && (
          <Section>
            <Row
              name={t(recipe ? 'discard' : 'start_over')}
              onPress={() => {
                setDraft(original);
                setIsRestored(false);
                setIsNameMissing(false);
                setIsWriting(false);
                notes.current?.blur();
                notes.current?.setValue(original.notes ?? '');
              }}
            />
          </Section>
        )}
        <View style={styles.top}>
          <TextInput
            ref={name}
            accessibilityLabel={t('name')}
            placeholder={t('name')}
            placeholderTextColor={colors.labelFaint}
            value={draft.name}
            onChangeText={(text) => change({ name: text })}
            autoFocus={!draft.name}
            multiline
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            selectionColor={colors.primary}
            maxFontSizeMultiplier={1.5}
            style={[type.title, styles.name, { color: colors.label }]}
          />
          {isNameMissing && !draft.name.trim() && <Problem>{t('name_missing')}</Problem>}
          {hasPhoto ? (
            <PhotoField recipe={recipe} local={draft.photo} isSending={isSendingLong} onPress={() => void changePhoto()} />
          ) : (
            <View style={styles.beginnings}>
              <Pills
                pills={[
                  { label: t('photo_add'), onPress: () => void changePhoto() },
                  ...(!recipe && isOnlyNamed ? [{ label: t('import_start'), onPress: () => router.push('/import') }] : []),
                ]}
              />
            </View>
          )}
        </View>

        <SectionHeader title={t('ingredients')} />
        <IngredientsEditor
          ingredients={draft.ingredients}
          onEdit={(ingredient) => void editIngredient(ingredient)}
          onRemove={removeIngredient}
          onReorder={(ingredients) => change({ ingredients })}
        />
        <Placed isFirst={!draft.ingredients.length} isLast>
          <Row
            name={t('ingredient_add')}
            trailing={<SystemIcon of="add" color="labelMuted" />}
            onPress={addIngredients}
          />
        </Placed>

        <SectionHeader title={t('preparation')} />
        <NotesEditor
          ref={notes}
          initialHtml={opened.notes ?? ''}
          // It also reports the text it was given, written its own way.
          onChange={(html) => isWriting && change({ notes: html })}
          onWriting={setIsWriting}
          onFormat={setFormat}
        />

        <SectionHeader title={t('time')} />
        <Pills
          pills={EFFORTS.map((effort) => ({
            label: capitalize(t(`effort.${effort}`)),
            isChosen: effort === (draft.effort ?? 'normal'),
            onPress: () => change({ effort }),
          }))}
        />
        <SectionHeader title={t('meals')} />
        <Pills
          pills={CATEGORIES.map((category) => ({
            label: capitalize(t(`meals:categories.${category}`)),
            isChosen: mealTypes.includes(category),
            onPress: () =>
              change({ meal_types: CATEGORIES.filter((other) => (other === category) !== mealTypes.includes(other)) }),
          }))}
        />
        <Section>
          <SwitchRow name={t('suggest')} value={draft.suggest ?? true} onChange={(suggest) => change({ suggest })} />
        </Section>
        <Section title={t('reminder')}>
          <Field
            accessibilityLabel={t('reminder')}
            placeholder={t('reminder_example')}
            value={draft.reminder_text ?? ''}
            onChangeText={(text) => change({ reminder_text: text })}
            returnKeyType="done"
          />
        </Section>
        {recipe && (
          <Section>
            <Row
              name={t('delete')}
              tone="destructive"
              onPress={() => {
                // Back to where the recipe was opened from.
                router.dismiss(previousScreen() === 'recipe/[id]' ? 2 : 1);
                void remove(recipe);
              }}
            />
          </Section>
        )}
      </View>
    </FormPage>
  );
}

const styles = StyleSheet.create({
  top: { gap: 16, paddingTop: 20, paddingHorizontal: MARGIN },
  // Without the space above it large letters lose their tops.
  name: { padding: 0, paddingTop: 8, marginTop: -8 },
  beginnings: { marginHorizontal: -MARGIN },
});
