import { Plus, X } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, type StyleProp, type TextInputInstance, useWindowDimensions, View, type ViewStyle } from 'react-native';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import type { AnimatedRef } from 'react-native-reanimated';
import { GlassTouch } from '@/components/native/glass-touch';
import { MOST } from '@/components/native/text';
import { ActionRow, Growing } from '@/components/recipes/form-parts';
import { MovableRows } from '@/components/recipes/movable-rows';
import { TextPicture } from '@/components/recipes/text-picture';
import { TipIcon } from '@/components/recipes/tip';
import type { TextWriting } from '@/components/recipes/use-text-writing';
import { MARGIN } from '@/constants/design';
import { appear } from '@/constants/motion';
import { recipePicture } from '@/data/recipes';
import { useColors } from '@/hooks/use-styles';
import { newPicture } from '@/lib/recipe-draft';
import { findTimers } from '@/lib/recipe-text';
import { type EditedPart, inGroups, type PartGroup } from '@/lib/recipe-writing';

type Props = {
  scroll: AnimatedRef<KeyboardAwareScrollViewRef>;
  parts: EditedPart[];
  writing: TextWriting;
  /** Without it nothing is saved yet. */
  recipeId?: number;
  /** Those that still come from the page of the recipe. */
  pictures?: string[];
};

/** The text of a recipe, like in a notebook: every paragraph can be moved, together with the tips under it. */
export function TextEditor({ scroll, parts, writing, recipeId = 0, pictures }: Props) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  // What a paragraph is dragged by stands next to its first line, also in large text.
  const firstLine = { height: 2 * PADDING + 22 * Math.min(useWindowDimensions().fontScale, MOST.body) };
  const groups = inGroups(parts);
  const nameOf = ({ parts: [first] }: PartGroup) => (first!.kind === 'picture' ? t('picture') : first!.text || t(first!.kind === 'heading' ? 'part' : 'paragraph'));
  const remove = (key: string) => writing.arrange(parts.filter((part) => part.key !== key));
  return (
    <>
      <MovableRows
        scroll={scroll}
        rows={groups}
        nameOf={nameOf}
        // Writing goes on at once, so a paragraph only appears and disappears.
        itemEntering={appear}
        itemExiting={null}
        onGrab={Keyboard.dismiss}
        onArrange={(next) => writing.arrange(next.flatMap((group) => group.parts))}
      >
        {({ parts: [first, ...tips] }, index, handle) => {
          const isHeading = first!.kind === 'heading';
          if (first!.kind === 'picture') {
            const uri = newPicture({ pictures }, first!.text);
            return (
              <View style={[s.picture, { backgroundColor: c.page }]}>
                {/* A page can refuse to give one, and then there is nothing to save. */}
                <TextPicture source={uri ? { uri } : recipePicture(recipeId, first!.text)} size={first!.size} onLost={uri ? () => remove(first!.key) : undefined}>
                  <GlassTouch accessibilityLabel={t('photo_delete')} onPress={() => remove(first!.key)} containerStyle={s.corner} style={s.remove}>
                    <X size={18} color={c.onSurface} strokeWidth={2.4} />
                  </GlassTouch>
                </TextPicture>
                <View style={[s.handle, firstLine]}>{handle}</View>
              </View>
            );
          }
          return (
            <View style={[isHeading && index > 0 && s.heading, { backgroundColor: c.page }]}>
              <View style={s.part}>
                <PartField part={first!} label={t(isHeading ? 'part' : 'paragraph')} writing={writing} style={tips.length > 0 && s.withTips} />
              </View>
              {tips.map((tip) => (
                <View key={tip.key} style={s.part}>
                  <TipIcon />
                  <PartField part={tip} label={t('tip')} writing={writing} style={s.tip} />
                </View>
              ))}
              <View style={[s.handle, firstLine]}>{handle}</View>
            </View>
          );
        }}
      </MovableRows>
      <ActionRow name={t('paragraph_add')} Icon={Plus} isMuted onPress={writing.add} />
    </>
  );
}

type FieldProps = Pick<Props, 'writing'> & { part: EditedPart; label: string; style?: StyleProp<ViewStyle> };

function PartField({ part: { key, text, kind }, label, writing, style }: FieldProps) {
  const { t } = useTranslation('recipes');
  const { width } = useWindowDimensions();
  const field = useRef<TextInputInstance>(null);
  const caret = writing.caret?.key === key ? writing.caret : undefined;
  useEffect(() => {
    if (!caret) return;
    let frame = 0;
    const write = () =>
      field.current?.measureInWindow((x) => {
        // A new paragraph waits beside the screen for its place, and the page would jump to it.
        if (x > width) return void (frame = requestAnimationFrame(write));
        field.current?.focus();
        field.current?.setSelection(caret.at, caret.at);
      });
    write();
    return () => cancelAnimationFrame(frame);
  }, [caret, width]);
  return (
    <Growing
      ref={(instance) => {
        field.current = instance;
        writing.attach(key, instance);
      }}
      accessibilityLabel={label}
      hitSlop={{ top: PADDING, bottom: PADDING }}
      onBlur={() => writing.end(key)}
      onChangeText={(next) => writing.write(key, next)}
      onFocus={() => writing.begin(key)}
      onKeyPress={({ nativeEvent }) => nativeEvent.key === 'Backspace' && writing.backspace(key)}
      onSelectionChange={({ nativeEvent }) => writing.select(key, nativeEvent.selection)}
      onSubmitEditing={() => writing.enter(key)}
      placeholder={kind === 'heading' ? t('part') : undefined}
      returnKeyType="default"
      submitBehavior="submit"
      style={[s.field, style]}
      value={text}
      marked={kind === 'heading' ? NOTHING : timesIn(text)}
      isMuted={kind === 'tip'}
      variant={kind === 'heading' ? 'headline' : 'body'}
    />
  );
}

const PADDING = 11;
/** From a paragraph to its tip. */
const CLOSE = 5;
const NOTHING: ReturnType<typeof timesIn> = [];
const timesIn = (text: string) => findTimers(text).map(({ start, text: time }) => ({ start, end: start + time.length }));

const s = StyleSheet.create({
  // On the right there is room for what the row is dragged by.
  part: { flexDirection: 'row', gap: 8, paddingLeft: MARGIN, paddingRight: 56 },
  heading: { marginTop: 16 },
  field: { flex: 1, paddingVertical: PADDING },
  // Close to the paragraph, so that the two read as one thing.
  withTips: { paddingBottom: CLOSE },
  tip: { paddingTop: 0 },
  picture: { paddingLeft: MARGIN, paddingRight: 56, paddingVertical: 8 },
  corner: { position: 'absolute', top: 0, right: 0, width: 52, height: 52, alignItems: 'flex-end', padding: 8 },
  remove: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  /** Only next to the first line, so that a finger can scroll along a long one. */
  handle: { position: 'absolute', top: 0, right: 0, width: 64 },
});
