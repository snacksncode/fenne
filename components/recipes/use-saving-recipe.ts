import { useNavigation } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard } from 'react-native';
import { isIngredient, isUndecided } from '@/components/recipes/edited-recipe';
import type { useEditedRecipe } from '@/components/recipes/use-edited-recipe';
import { useRemoveRecipe } from '@/components/recipes/use-remove-recipe';
import { useSaveRecipe } from '@/components/recipes/use-save-recipe';
import { type RecipeDTO, useDeleteRecipePhoto, useSetRecipePhoto, useSetRecipePictures } from '@/data/recipes';
import { useAskToLeave } from '@/hooks/use-ask-to-leave';
import { haptics } from '@/lib/haptics';
import { hideMessage, showError, showMessage } from '@/lib/message';
import { finishAtRecipe, go, leave } from '@/lib/navigation';
import { newPictures, type RecipeDraft } from '@/lib/recipe-draft';

export type PlannedDish = { name: string; recipe_id: number };

type Props = {
  recipe?: RecipeDTO;
  original: RecipeDraft;
  edited: ReturnType<typeof useEditedRecipe>;
  onPlan?: (dish: PlannedDish) => Promise<boolean>;
  onEnd?: () => void;
  onDiscard: () => void;
};

const isSent = (sending: Promise<unknown> | null) => sending?.then(() => true, () => false) ?? true;

export function useSavingRecipe({ recipe, original, edited: { form, isChanged, finish }, onPlan, onEnd, onDiscard }: Props) {
  const { t } = useTranslation('recipes');
  const navigation = useNavigation();
  const askToLeave = useAskToLeave();
  const { mutateAsync: setPhoto } = useSetRecipePhoto();
  const { mutateAsync: deletePhoto } = useDeleteRecipePhoto();
  const { mutateAsync: setPictures } = useSetRecipePictures();
  const remove = useRemoveRecipe();
  const { add, change: saveChanges } = useSaveRecipe();
  const [saving, setSaving] = useState<'recipe' | 'photo' | null>(null);
  const isSaving = useRef(false);
  const isDone = useRef(false);

  const previousScreen = () => navigation.getState()?.routes.at(-2)?.name;
  const send = (final: RecipeDraft) => (recipe ? saveChanges(recipe.id, original, final) : add(final));
  const finishPhotos = async (id: number, photo: Promise<unknown> | null, pictures: Promise<unknown> | null) => {
    if (!photo && !pictures) return false;
    setSaving('photo');
    const previous = previousScreen();
    const path = onPlan ? '/' : onEnd || !previous || previous === '(tabs)' || previous === 'recipe/[id]' ? `/recipe/${id}` : `/${previous}`;
    const [hasPhoto, hasPictures] = await Promise.all([isSent(photo), isSent(pictures)]);
    if (hasPhoto && hasPictures) return false;
    showMessage({ text: t(hasPhoto ? 'pictures_failed' : 'photo_failed'), path, stays: true });
    return true;
  };
  const finishAt = (id: number, { hasMessage, isPlanned }: { hasMessage: boolean; isPlanned?: boolean }) => {
    if (!navigation.isFocused()) return;
    if (onEnd) return onEnd();
    if (onPlan) return leave(isPlanned ? 2 : 1);
    if (previousScreen() !== '(tabs)' || (recipe && !hasMessage)) leave();
    else finishAtRecipe(id);
  };
  const saveAll = async (final: RecipeDraft) => {
    const saved = send(final);
    const newPhoto = final.photo ? setPhoto({ id: saved, uri: final.photo }) : null;
    const inText = newPictures(final);
    const pictures = inText.length ? setPictures({ id: saved, pictures: inText }) : null;
    [newPhoto, pictures].forEach((sending) => sending?.catch(() => {}));
    const id = await saved;
    isDone.current = true;
    const isPlanned = await onPlan?.({ name: final.name.trim(), recipe_id: id });
    const hasMessage = await finishPhotos(id, final.photo === null ? deletePhoto(id) : newPhoto, pictures);
    if (isPlanned !== false) haptics.done();
    finishAt(id, { hasMessage, isPlanned });
  };

  const save = async () => {
    if (isSaving.current || isDone.current) return;
    isSaving.current = true;
    Keyboard.dismiss();
    hideMessage();
    setSaving('recipe');
    const final = finish();
    try {
      await saveAll(final);
    } catch (error) {
      haptics.refuse();
      showError(error, t, { what: t('save_failed'), stays: true });
    }
    setSaving(null);
    isSaving.current = false;
  };
  const close = () => {
    if (isSaving.current && !isDone.current) return;
    if (!isChanged || isDone.current) return (onEnd ?? go.back)();
    const canSave = !!form.name.trim() && !form.ingredients.filter(isIngredient).some(isUndecided);
    askToLeave({
      title: recipe ? undefined : t(canSave ? 'new_save' : 'new_discard'),
      onSave: canSave ? () => void save() : undefined,
      onDiscard: () => {
        isDone.current = true;
        onDiscard();
        (onEnd ?? leave)();
      },
    });
  };
  const removeRecipe = (gone: RecipeDTO) => {
    if (isDone.current) return;
    isDone.current = true;
    leave(!onEnd && previousScreen() === 'recipe/[id]' ? 2 : 1);
    void remove(gone);
  };

  return { saving, save, close, removeRecipe };
}
