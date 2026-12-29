import { Carrot, Heading, KeyboardOff, Lightbulb, Timer } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, ScrollView, StyleSheet } from 'react-native';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { Tool, Toolbar, ToolSpace } from '@/components/recipes/toolbar';
import type { TextWriting } from '@/components/recipes/use-text-writing';
import { AROUND, PILL } from '@/components/ui/time-chip';
import { BUTTON_GAP } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import type { DraftIngredient } from '@/lib/recipe-draft';

const MINUTES = [5, 10, 15, 20, 30, 45, 60];

type Props = {
  writing: TextWriting;
  /** Their names can be put in the text. */
  ingredients: DraftIngredient[];
};

/** What a paragraph can become and what to put in it. */
export function WritingToolbar({ writing, ingredients }: Props) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const [inserting, setInserting] = useState<'time' | 'ingredient'>();
  const { part } = writing;
  if (!part) return null;

  const isText = part.kind !== 'heading';
  // The same sugar can be on the list twice.
  const names = [...new Set(ingredients.map(({ label, name }) => shortName(label ?? name)).filter(Boolean))];
  const toggle = (kind: typeof inserting) => setInserting(inserting === kind ? undefined : kind);
  const time = <Tool name={t('timer_add')} Icon={Timer} isOn={inserting === 'time'} isOff={!isText} onPress={() => toggle('time')} />;
  const ingredient = names.length > 0 && (
    <Tool name={t('ingredient_insert')} Icon={Carrot} isOn={inserting === 'ingredient'} isOff={!isText} onPress={() => toggle('ingredient')} />
  );
  const insert = (words: string) => {
    haptics.select();
    writing.insert(words);
    setInserting(undefined);
  };
  if (isText && inserting === 'time')
    return (
      <Toolbar>
        {time}
        <Words>
          {MINUTES.map((count) => (
            <GlassTouch key={count} accessibilityLabel={t('minutes', { count })} hitSlop={AROUND} onPress={() => insert(t('minutes', { count }))} tint={c.pill} edge={c.pillOutline} style={s.word}>
              <Text variant="section" color="onPill" maxFontSizeMultiplier={1.3}>{t('minutes_short', { count })}</Text>
            </GlassTouch>
          ))}
        </Words>
      </Toolbar>
    );
  if (isText && inserting === 'ingredient' && ingredient)
    return (
      <Toolbar>
        {ingredient}
        <Words>
          {names.map((name) => (
            <GlassTouch
              key={name}
              hitSlop={AROUND}
              onPress={() => insert(name)}
              tint={c.floatingSelected}
              edge={c.cardOutline}
              style={s.word}
            >
              <Text variant="section" maxFontSizeMultiplier={1.3}>{name}</Text>
            </GlassTouch>
          ))}
        </Words>
      </Toolbar>
    );
  return (
    <Toolbar>
      <Tool name={t('part')} Icon={Heading} isOn={part.kind === 'heading'} onPress={writing.toggleHeading} />
      <Tool name={t('tip')} Icon={Lightbulb} isOn={part.kind === 'tip'} isOff={!writing.canBeTip} onPress={writing.toggleTip} />
      {time}
      {ingredient}
      <ToolSpace />
      <Tool name={t('close_keyboard')} Icon={KeyboardOff} onPress={() => Keyboard.dismiss()} />
    </Toolbar>
  );
}

/** "Masło, roztopione" is "Masło" in a sentence. */
const shortName = (name: string) => name.replace(/[,;(].*$/s, '').trim();

const ROOM = 14;

const Words = ({ children }: { children: ReactNode }) => (
  <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} style={s.words} contentContainerStyle={s.inside}>
    {children}
  </ScrollView>
);

const s = StyleSheet.create({
  // Higher than the bar, because it cuts off what grows under the finger.
  words: { flex: 1, marginVertical: -ROOM, borderRadius: 30 },
  inside: { gap: BUTTON_GAP, paddingVertical: ROOM, paddingHorizontal: BUTTON_GAP, alignItems: 'center' },
  word: { minHeight: PILL, borderRadius: PILL / 2, paddingHorizontal: 12, justifyContent: 'center' },
});
