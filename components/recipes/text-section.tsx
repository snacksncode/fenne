import { WandSparkles } from 'lucide-react-native';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { ActionRow, Heading } from '@/components/recipes/form-parts';
import { TextEditor } from '@/components/recipes/text-editor';

type Props = ComponentProps<typeof TextEditor> & {
  /** Only a text that has something to put in order. */
  canArrange: boolean;
  isArranging: boolean;
  onArrange: () => void;
};

/** How to make it, all in one text, and making it out of anything. Apart from the form, or a letter in the name would draw all the text again. */
export function TextSection({ scroll, parts, writing, recipeId, pictures, canArrange, isArranging, onArrange }: Props) {
  const { t } = useTranslation('recipes');
  return (
    <>
      <Heading kind="steps">{t('preparation')}</Heading>
      <TextEditor scroll={scroll} parts={parts} writing={writing} recipeId={recipeId} pictures={pictures} />
      {(canArrange || isArranging) && parts.some(({ kind, text }) => kind !== 'picture' && text.trim()) && (
        <ActionRow name={t(isArranging ? 'arranging' : 'arrange')} Icon={WandSparkles} isMuted isBusy={isArranging} onPress={onArrange} />
      )}
    </>
  );
}
