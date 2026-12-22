import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { Field } from '@/components/native/field';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { FormPage } from '@/components/native/form-page';
import { useImportRecipe, type ImportedRecipeDTO } from '@/data/recipes';
import { errorMessage } from '@/i18n/error-messages';
import { haptics } from '@/lib/haptics';
import { importSource, MAX_IMPORT } from '@/lib/import-source';
import { draftFromImport, useRecipeDraft } from '@/lib/recipe-draft';

/** A link or a whole recipe. What comes out is a new recipe to correct, open in its usual form. */
export default function ImportRecipeScreen() {
  const { t } = useTranslation(['recipes', 'errors']);
  const router = useRouter();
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

  return (
    <FormPage title={t('import')} save={isPending ? undefined : { label: t('import_read'), onPress: start }}>
      <Section>
        <Field
          accessibilityLabel={t('import_example')}
          placeholder={t('import_example')}
          value={text}
          onChangeText={(next) => {
            setText(next);
            reset();
          }}
          error={error ? errorMessage(error, t) : data?.problem && t(`import_problem.${data.problem}`)}
          editable={!isPending}
          multiline
          maxLength={MAX_IMPORT}
          autoFocus
          autoCapitalize="none"
        />
      </Section>
      {isPending && <ActivityIndicator accessibilityLabel={t('import')} style={styles.spinner} />}
      {/* The link stays in the recipe also when there is nothing to read behind it. */}
      {data?.problem && data.source_url && (
        <Section>
          <Row name={t('import_by_hand')} tone="tint" onPress={() => open(data)} />
        </Section>
      )}
    </FormPage>
  );
}

const styles = StyleSheet.create({ spinner: { paddingTop: 32 } });
