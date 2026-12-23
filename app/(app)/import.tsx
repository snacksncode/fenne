import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput, View } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/native/button';
import { SheetHeader } from '@/components/native/sheet-header';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { CARD_RADIUS, MARGIN, type } from '@/constants/design';
import { useImportRecipe, type ImportedRecipeDTO } from '@/data/recipes';
import { createStyles, useColors } from '@/hooks/use-styles';
import { errorMessage } from '@/i18n/error-messages';
import { haptics } from '@/lib/haptics';
import { importSource, MAX_IMPORT } from '@/lib/import-source';
import { draftFromImport, useRecipeDraft } from '@/lib/recipe-draft';

/** A link or a whole recipe. What comes out is a new recipe to correct, open in its usual form. */
export default function ImportRecipeScreen() {
  const { t } = useTranslation(['recipes', 'errors']);
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardState((state) => state.height);
  const { save } = useRecipeDraft();
  const { mutate, isPending, data, error, reset } = useImportRecipe();
  const [text, setText] = useState('');

  const open = (recipe: ImportedRecipeDTO) => {
    save(draftFromImport(recipe));
    // Another number opens the form again, now with this draft.
    router.dismissTo({ pathname: '/new-recipe', params: { imported: Date.now() } });
  };
  const start = () => {
    const source = importSource(text);
    if (!source || isPending) return;
    mutate(source, {
      onSuccess: (recipe) => (recipe.problem ? haptics.refuse() : open(recipe)),
      onError: haptics.refuse,
    });
  };

  const refused = error ? errorMessage(error, t) : data?.problem && t(`import_problem.${data.problem}`);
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
              reset();
            }}
            editable={!isPending}
            multiline
            maxFontSizeMultiplier={2}
            maxLength={MAX_IMPORT}
            autoFocus
            autoCapitalize="none"
            // A link would be underlined in red.
            spellCheck={false}
            autoCorrect={false}
            style={styles.input}
          />
        </View>
        {refused && (
          <Text variant="subheadline" color="destructive" accessibilityLiveRegion="assertive" maxFontSizeMultiplier={2}>
            {refused}
          </Text>
        )}
        <Button
          title={t('import_read')}
          variant="main"
          isLoading={isPending}
          isDisabled={!text.trim()}
          onPress={start}
        />
        {/* The link stays in the recipe also when there is nothing to read behind it. */}
        {data?.problem && data.source_url && (
          <Touch
            onPress={() => {
              haptics.tap();
              open(data);
            }}
            style={styles.byHand}
          >
            <Text variant="headline" color="tint" maxFontSizeMultiplier={2} style={styles.centered}>
              {t('import_by_hand')}
            </Text>
          </Touch>
        )}
      </View>
    </>
  );
}

const { lineHeight: _, ...font } = type.body;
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
    ...font,
    flexShrink: 1,
    minHeight: 92,
    paddingTop: 0,
    paddingBottom: 0,
    textAlignVertical: 'top',
    color: colors.label,
  },
  byHand: { minHeight: 44, justifyContent: 'center' },
  centered: { textAlign: 'center' },
}));
