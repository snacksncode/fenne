import { usePrefetchQuery } from '@tanstack/react-query';
import { ArrowDown, Check, Star, Trash2 } from 'lucide-react-native';
import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, View, type ViewInstance } from 'react-native';
import type { EnrichedTextInputInstance } from 'react-native-enriched-html';
import { MovingView, Still } from '@/components/native/moving-view';
import { BLANK, draftOf, type EditedIngredient, isIngredient, isUndecided } from '@/components/recipes/edited-recipe';
import { NameField, TimesField } from '@/components/recipes/form-fields';
import { ActionRow, Heading } from '@/components/recipes/form-parts';
import { IngredientSheet } from '@/components/recipes/ingredient-sheet';
import { IngredientsEditor } from '@/components/recipes/ingredients-editor';
import { NotesEditor, type NotesFormat, NotesToolbar } from '@/components/recipes/notes-editor';
import { RecipeShell, useRecipeShell } from '@/components/recipes/recipe-shell';
import { ReminderField } from '@/components/recipes/reminder-field';
import { TextSection } from '@/components/recipes/text-section';
import { useArrangeText } from '@/components/recipes/use-arrange-text';
import { useEditedRecipe } from '@/components/recipes/use-edited-recipe';
import { usePickPhoto } from '@/components/recipes/use-photo';
import { type PlannedDish, useSavingRecipe } from '@/components/recipes/use-saving-recipe';
import { useTextWriting } from '@/components/recipes/use-text-writing';
import { WritingToolbar } from '@/components/recipes/writing-toolbar';
import { type PhotoSource, PhotoSourceSheet } from '@/components/ui/photo-source-sheet';
import { Portal } from '@/components/ui/portal';
import { BottomSheet } from '@/components/ui/sheet';
import { TITLED_SPACE } from '@/constants/design';
import { appear, vanish } from '@/constants/motion';
import { catalogQuery, productsQuery } from '@/data/products';
import type { RecipeDTO } from '@/data/recipes';
import { useDelayed } from '@/hooks/use-delayed';
import { showMessage } from '@/lib/message';
import { go } from '@/lib/navigation';
import type { RecipeDraft } from '@/lib/recipe-draft';
import { hasLongText } from '@/lib/recipe-writing';
import type { EditedPart } from '@/lib/recipe-writing';

const NOTHING: EditedPart[] = [];

type Props = {
  /** The one to change. Without it, a new one. */
  recipe?: RecipeDTO;
  /** What a new recipe starts with. */
  name?: string;
  /** A new recipe that is already written. */
  start?: RecipeDraft;
  /** What an import has read. Closing the form asks about it as about anything written by hand. */
  imported?: RecipeDraft;
  /** Puts the new recipe in the Menu that asked for it. Tells whether it was saved there. */
  onPlan?: (dish: PlannedDish) => Promise<boolean>;
};

/** A screen of its own for writing: a new recipe, or one that has just been cooked and had nothing in it. */
export const RecipeForm = (props: Props) => (
  <RecipeShell isCover isEditing recipe={props.recipe ?? { id: 0, photo_id: null }} onClose={go.back}>
    <RecipeEditor {...props} />
  </RecipeShell>
);

/** Everything about a recipe that can be written, inside a `RecipeShell`. Closing it asks what to do with the changes. With `onEnd` it took the place of the recipe on the same page, and gives it back there. */
export function RecipeEditor({ recipe, name: firstName = '', start, imported, onPlan, onEnd }: Props & { onEnd?: () => void }) {
  // For reading what is written as an ingredient and for its units.
  usePrefetchQuery(productsQuery);
  usePrefetchQuery(catalogQuery);
  const [original] = useState<RecipeDraft>(() => (recipe ? draftOf(recipe) : (start ?? { ...BLANK, name: firstName })));
  const edited = useEditedRecipe(original, { ...original, ...imported });
  const { t } = useTranslation('recipes');
  const { scroll, show, hasPhoto, photoQuestion, setEditing } = useRecipeShell();
  const { form, isChanged, change, changeIngredient } = edited;
  const { name, photo, ingredients: rows, written } = form;
  const ingredients = rows.filter(isIngredient);
  const { saving, save, close, removeRecipe } = useSavingRecipe({ recipe, original, edited, onPlan, onEnd, onDiscard: () => onEnd && setEditing(undefined) });
  const isSendingLong = useDelayed(saving === 'photo');

  const paragraphs = written ?? NOTHING;
  const writing = useTextWriting(paragraphs, edited.changeWritten);
  const { isArranging, arrange } = useArrangeText({ name, ingredients: rows, written: paragraphs }, change);
  const notes = useRef<EnrichedTextInputInstance>(null);
  const [isWritingNotes, setIsWritingNotes] = useState(false);
  const [format, setFormat] = useState<NotesFormat | null>(null);

  /** Where the recipe still gives a few to choose from. */
  const left = ingredients.filter(isUndecided).length;
  const choice = useRef<ViewInstance>(null);
  const showChoice = () => {
    Keyboard.dismiss();
    show(choice.current);
  };

  const text = left ? t('left_to_choose', { left }) : t(isSendingLong ? 'photo_sending' : 'save');
  // On the page of the recipe it also ends the changes when there were none.
  const isOff = isArranging || (!left && (!name.trim() || (!!recipe && !isChanged && !onEnd)));
  const isBusy = !!saving;
  const isLocked = isBusy || isArranging;
  const hasToolbar = !isBusy && (isWritingNotes || !!writing.part);
  const press = useEffectEvent(() => {
    if (left) showChoice();
    else if (onEnd && !isChanged) onEnd();
    else void save();
  });
  const pressClose = useEffectEvent(() => close());
  // Before anything is drawn, so that the button never shows something else first.
  const savedPhoto = recipe?.photo_id ?? null;
  const hasSuggestions = edited.suggestions.length > 0;
  useLayoutEffect(
    () => setEditing({ photo, savedPhoto, text, Icon: left ? ArrowDown : Check, isQuiet: !!left, isOff, isBusy, isLocked, hasToolbar, hasSuggestions, onPress: () => press(), onClose: () => pressClose() }),
    [setEditing, photo, savedPhoto, text, left, isOff, isBusy, isLocked, hasToolbar, hasSuggestions]
  );

  const pickPhoto = usePickPhoto();
  /** The open one, by its key. */
  const [opening, setOpening] = useState<string>();
  const choosePhoto = async (from: PhotoSource) => {
    const uri = await pickPhoto(from);
    if (uri) change({ photo: uri });
  };
  const deletePhoto = () => {
    // Deleting the photo of a recipe that has none changes nothing.
    change({ photo: recipe?.photo_id != null ? null : undefined });
    photoQuestion.close();
    showMessage({ text: t('photo_deleted'), undo: () => change({ photo }) });
  };

  return (
    <>
      <NameField name={name} isFresh={!!onEnd} onChange={(next) => change({ name: next })} />
      <TimesField times={form.meal_types ?? []} onChange={(meal_types) => change({ meal_types })} />

      <MovingView entering={onEnd && appear} exiting={vanish}>
        <Still>
          <Heading isOverLines kind="ingredients">{t('ingredients')}</Heading>
          <IngredientsEditor
            scroll={scroll}
            rows={rows}
            onChange={(next) => change({ ingredients: next })}
            onRename={(key, heading) => changeIngredient(key, { heading })}
            onOpen={({ key }) => {
              Keyboard.dismiss();
              setOpening(key);
            }}
            choice={choice}
            onDecide={(key, option) => changeIngredient(key, { ...option, alternatives: undefined })}
            adding={edited.adding}
            suggestions={edited.suggestions}
            onWrite={(adding) => change({ adding })}
            onAdd={edited.addWritten}
            onChoose={edited.addSuggested}
          />

          {written ? (
            <TextSection scroll={scroll} parts={written} writing={writing} recipeId={recipe?.id} pictures={form.pictures} canArrange={!imported && (!ingredients.length || hasLongText(written))} isArranging={isArranging} onArrange={() => void arrange()} />
          ) : (
            <>
              <Heading kind="steps">{t('preparation')}</Heading>
              <NotesEditor
                ref={notes}
                initialHtml={imported?.notes ?? original.notes ?? ''}
                // It also reports the text it was given, written its own way.
                onChange={(html) => isWritingNotes && change({ notes: html })}
                onWriting={setIsWritingNotes}
                onFormat={setFormat}
              />
            </>
          )}

          <View style={{ marginTop: TITLED_SPACE }}>
            <ReminderField text={form.reminder_text ?? ''} onChange={(next) => change({ reminder_text: next })} />
            <ActionRow name={t('suggest')} Icon={Star} isOn={form.suggest ?? true} onPress={() => change({ suggest: !(form.suggest ?? true) })} />
            {recipe && <ActionRow name={t('delete')} Icon={Trash2} isDestructive onPress={() => removeRecipe(recipe)} />}
          </View>
        </Still>
      </MovingView>

      <Portal>
        {isWritingNotes && !saving && <NotesToolbar editor={notes} format={format} />}
        {!saving && <WritingToolbar writing={writing} ingredients={ingredients} />}
      </Portal>
      <EditedSheet
        ingredient={ingredients.find(({ key }) => key === opening)}
        onChange={changeIngredient}
        onRemove={(key) => change({ ingredients: rows.filter((one) => one.key !== key) })}
        onClose={() => setOpening(undefined)}
      />
      <PhotoSourceSheet isOpen={photoQuestion.isOpen} onClose={photoQuestion.close} onChoose={(from) => void choosePhoto(from)} onDelete={hasPhoto ? deletePhoto : undefined} />
    </>
  );
}

type EditedSheetProps = {
  /** Without one the sheet is closed. */
  ingredient?: EditedIngredient;
  onChange: (key: string, next: Partial<EditedIngredient>) => void;
  onRemove: (key: string) => void;
  onClose: () => void;
};

function EditedSheet({ ingredient, onChange, onRemove, onClose }: EditedSheetProps) {
  const close = () => {
    // Somebody has looked at it.
    if (ingredient?.uncertain) onChange(ingredient.key, { uncertain: false });
    onClose();
  };
  return (
    <BottomSheet isOpen={!!ingredient} onClose={close}>
      {ingredient && (
        <IngredientSheet
          key={ingredient.key}
          ingredient={ingredient}
          onChange={(next) => onChange(ingredient.key, next)}
          onRemove={() => {
            onRemove(ingredient.key);
            onClose();
          }}
          onClose={close}
        />
      )}
    </BottomSheet>
  );
}
