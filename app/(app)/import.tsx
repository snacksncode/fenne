import { Stack, useRouter } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, TextInput, View } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/native/button';
import { SheetHeader } from '@/components/native/sheet-header';
import { Failed } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { Problem } from '@/components/recipes/problem';
import { CARD_RADIUS, MARGIN, inField, type } from '@/constants/design';
import { useImportRecipe, type ImportedRecipeDTO } from '@/data/recipes';
import { useDelayed } from '@/hooks/use-delayed';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { importSource, MAX_IMPORT } from '@/lib/import-source';
import { draftByHand, draftFromImport, useRecipeDraft, type RecipeDraft } from '@/lib/recipe-draft';
import { forgetShared, useSharedText } from '@/lib/shared';
import { isHtmlEmpty } from '@/utils/is-html-empty';

/** Why there is no recipe: the request has failed, or the server has read the page and found none. */
type Refusal = { error: Error } | { problem: NonNullable<ImportedRecipeDTO['problem']> | 'photo' };

/** A shared picture comes without a text. */
const refusalOf = (shared: ReturnType<typeof useSharedText>): Refusal | null =>
  shared && !shared.text ? { problem: 'photo' } : null;

/** Written so far that an import would replace. A name alone goes along with it. */
const isWritten = (draft: RecipeDraft) =>
  draft.ingredients.length > 0 || !isHtmlEmpty(draft.notes ?? '') || !!draft.photo;

/** A link or a whole recipe. What comes out is a new recipe to correct, open in its usual form. */
export default function ImportRecipeScreen() {
  const { t } = useTranslation(['recipes', 'errors']);
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardState((state) => state.height);
  const { saved, save } = useRecipeDraft();
  const { mutateAsync: importRecipe, isPending } = useImportRecipe();
  const shared = useSharedText();
  const [text, setText] = useState(shared?.text ?? '');
  const [taken, setTaken] = useState(shared);
  const [refusal, setRefusal] = useState(() => refusalOf(shared));
  const [isReplacing, setIsReplacing] = useState(false);
  const isLong = useDelayed(isPending);
  const isReading = useRef(false);
  const isOpen = useRef(true);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  const source = importSource(text);
  const unsaved = !isReplacing && saved && isWritten(saved) ? saved : null;

  const open = (draft: RecipeDraft) => {
    // A name written before is better than none.
    void save({ ...draft, name: draft.name || (saved && !isWritten(saved) ? saved.name : '') });
    // Another number opens the form again, now with this draft.
    router.dismissTo({ pathname: '/new-recipe', params: { imported: Date.now() } });
  };
  const read = async (written: string) => {
    const from = importSource(written);
    if (!from || isReading.current) return;
    isReading.current = true;
    Keyboard.dismiss();
    try {
      const recipe = await importRecipe(from);
      // Closed in the meantime, so nobody waits for it.
      if (!isOpen.current) return;
      if (!recipe.problem) return open(draftFromImport(recipe));
      haptics.refuse();
      setRefusal({ problem: recipe.problem });
    } catch (error) {
      if (!isOpen.current) return;
      haptics.refuse();
      setRefusal({ error: error as Error });
    } finally {
      isReading.current = false;
    }
  };

  // Something else shared while this screen is already open.
  if (shared && shared !== taken) {
    setTaken(shared);
    setText(shared.text);
    setRefusal(refusalOf(shared));
  }
  const readShared = useEffectEvent((written: string) => {
    forgetShared();
    if (!unsaved) void read(written);
  });
  const isReady = saved !== undefined && !isPending;
  useEffect(() => {
    if (!shared || !isReady) return;
    const timer = setTimeout(() => readShared(shared.text));
    return () => clearTimeout(timer);
  }, [shared, isReady]);

  return (
    <>
      <Stack.Screen options={{ title: t('import'), headerShown: false }} />
      <SheetHeader isModal title={t('import')} onClose={() => router.back()} />
      <View style={[styles.content, { paddingBottom: Math.max(keyboardHeight, insets.bottom) + 16 }]}>
        <View style={styles.field}>
          <TextInput
            accessibilityLabel={t('import_example')}
            placeholder={t('import_example')}
            placeholderTextColor={colors.labelMuted}
            selectionColor={colors.primary}
            value={text}
            onChangeText={(next) => {
              setText(next);
              setRefusal(null);
            }}
            editable={!isPending}
            multiline
            maxFontSizeMultiplier={2}
            maxLength={MAX_IMPORT}
            autoFocus={!shared}
            autoCapitalize="none"
            // A link would be underlined in red.
            spellCheck={false}
            autoCorrect={false}
            style={styles.input}
          />
        </View>
        {unsaved && source ? (
          <View style={styles.others}>
            <Text variant="headline" numberOfLines={3} style={styles.centered}>
              {unsaved.name.trim() ? t('import_unsaved', { name: unsaved.name.trim() }) : t('import_unsaved_unnamed')}
            </Text>
            <Button title={t('import_finish')} variant="main" onPress={() => router.dismissTo('/new-recipe')} />
            <Button
              title={t('import_replace')}
              onPress={() => {
                setIsReplacing(true);
                void read(text);
              }}
            />
          </View>
        ) : refusal && 'error' in refusal ? (
          <Failed isSmall error={refusal.error} what={t('import_failed')} onRetry={() => read(text)} />
        ) : (
          <>
            {refusal && !isPending && <Problem>{t(`import_problem.${refusal.problem}`)}</Problem>}
            <Button
              title={t('import_read')}
              variant="main"
              isLoading={isPending}
              isDisabled={!source}
              onPress={() => void read(text)}
            />
            {/* Under the button, so that it does not move. */}
            {isLong && isPending && (
              <Text variant="subheadline" color="labelMuted" accessibilityLiveRegion="polite" style={styles.centered}>
                {t(source && 'url' in source ? 'import_opening' : 'import_reading')}
              </Text>
            )}
          </>
        )}
        {/* Whatever was pasted goes along, so there is always a way out of here. */}
        {refusal && !unsaved && (
          <Touch
            onPress={() => {
              haptics.tap();
              open(draftByHand(source));
            }}
            style={styles.byHand}
          >
            <Text variant="headline" maxFontSizeMultiplier={2} style={styles.centered}>
              {t('import_by_hand')}
            </Text>
          </Touch>
        )}
      </View>
    </>
  );
}

const useStyles = createStyles((colors) => ({
  content: { flex: 1, gap: 12, paddingTop: 16, paddingHorizontal: MARGIN },
  // Grows with a long recipe, but only as far as the button still stays above the keyboard.
  field: {
    flexShrink: 1,
    minHeight: 120,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: CARD_RADIUS,
    borderCurve: 'continuous',
    backgroundColor: colors.control,
  },
  input: {
    ...inField(type.body),
    flexShrink: 1,
    minHeight: 92,
    paddingTop: 0,
    paddingBottom: 0,
    textAlignVertical: 'top',
    color: colors.label,
  },
  others: { gap: 8 },
  byHand: { minHeight: 44, justifyContent: 'center' },
  centered: { textAlign: 'center' },
}));
