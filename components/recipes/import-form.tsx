import { Image } from 'expo-image';
import { AlignLeft, ClipboardPaste, ImagePlus, Link2, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, TextInput, View } from 'react-native';
import { GlassTouch } from '@/components/native/glass-touch';
import { MovingView } from '@/components/native/moving-view';
import { Spinner } from '@/components/native/spinner';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { PhotoRow } from '@/components/recipes/photo-row';
import type { Page, useImporting } from '@/components/recipes/use-importing';
import { BigButton } from '@/components/ui/options';
import { PhotoSourceSheet } from '@/components/ui/photo-source-sheet';
import { CARD_RADIUS, inField, type } from '@/constants/design';
import { appear, bubblesAway, bubblesUp, moving, vanish } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';
import { caret } from '@/lib/caret';
import { MAX_IMPORT } from '@/lib/import-source';
import { nameOfPage, siteOf } from '@/lib/page-reader';

/** What a recipe can come from: first of all a link, and also photos and a text, alone or together. */
export function ImportForm({ importing }: { importing: ReturnType<typeof useImporting> }) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const { text, page, photos, write } = importing;
  const [isWriting, setIsWriting] = useState(false);
  const [isChoosing, setIsChoosing] = useState(false);
  const hasText = isWriting || !!text;
  const card = [s.card, { backgroundColor: c.card, borderColor: c.cardOutline }];
  return (
    <MovingView layout={moving} style={s.form}>
      {page ? <PageCard key="page" page={page} onRemove={importing.removeLink} /> : <LinkField key="link" onAdd={importing.addLink} onPaste={() => void importing.paste()} />}
      {photos.length > 0 && <MovingView layout={moving} entering={appear} exiting={vanish} style={card}><PhotoRow photos={photos} onRemove={importing.removePhoto} /></MovingView>}
      {hasText && (
        <MovingView layout={moving} entering={appear} exiting={vanish} style={[card, { backgroundColor: c.field }]}>
          <TextInput
            accessibilityLabel={t('import_text')}
            autoFocus={isWriting}
            maxFontSizeMultiplier={2}
            maxLength={MAX_IMPORT}
            multiline
            onBlur={() => setIsWriting(false)}
            onChangeText={write}
            placeholder={t('import_text')}
            placeholderTextColor={c.onSurfaceMuted}
            {...caret(c.active)}
            style={[inField(type.body), s.text, { color: c.onSurface }]}
            value={text}
          />
        </MovingView>
      )}
      <MovingView layout={moving} style={s.pair}>
        <BigButton
          isQuiet
          isOff={!importing.canAddPhotos}
          text={t('import_photos')}
          Icon={ImagePlus}
          onPress={() => {
            Keyboard.dismiss();
            setIsChoosing(true);
          }}
          style={{ flex: 1 }}
        />
        {!hasText && <BigButton isQuiet text={t('import_text')} Icon={AlignLeft} onPress={() => setIsWriting(true)} style={{ flex: 1 }} />}
      </MovingView>
      <PhotoSourceSheet isOpen={isChoosing} onClose={() => setIsChoosing(false)} onChoose={(from) => void importing.pick(from)} />
    </MovingView>
  );
}

/** More letters than a finger writes at once, so it was pasted and nothing more will come. */
const PASTED = 8;

function LinkField({ onAdd, onPaste }: { onAdd: (text: string) => void; onPaste: () => void }) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const [value, setValue] = useState('');
  const add = (next: string) => {
    if (!next.trim()) return;
    setValue('');
    onAdd(next);
  };
  return (
    <MovingView layout={moving} entering={appear} exiting={vanish} style={[s.field, { backgroundColor: c.field, borderColor: c.outline }]}>
      <TextInput
        accessibilityLabel={t('import_example')}
        autoCapitalize="none"
        autoCorrect={false}
        inputMode="url"
        maxFontSizeMultiplier={1.6}
        maxLength={MAX_IMPORT}
        onBlur={() => add(value)}
        onChangeText={(next) => (next.length - value.length >= PASTED ? add(next) : setValue(next))}
        onSubmitEditing={() => add(value)}
        placeholder={t('import_example')}
        placeholderTextColor={c.onSurfaceMuted}
        returnKeyType="done"
        spellCheck={false}
        {...caret(c.active)}
        style={[inField(type.body), s.link, { color: c.onSurface }]}
        value={value}
      />
      {!value && (
        <MovingView entering={bubblesUp} exiting={bubblesAway}>
          <GlassTouch accessibilityLabel={t('import_paste')} onPress={onPaste} tint={c.pill} edge={c.pillOutline} style={s.paste}>
            <ClipboardPaste size={20} color={c.onPill} strokeWidth={2.2} />
            <Text variant="headline" color="onPill" maxFontSizeMultiplier={1.4}>{t('import_paste')}</Text>
          </GlassTouch>
        </MovingView>
      )}
    </MovingView>
  );
}

/** The page that a link leads to. Its name and photo come as soon as it has opened. */
function PageCard({ page, onRemove }: { page: Page; onRemove: () => void }) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const { read, state, url } = page;
  const name = read && nameOfPage(read.page);
  return (
    <MovingView layout={moving} entering={appear} exiting={vanish} style={[s.site, { backgroundColor: c.card, borderColor: c.cardOutline }]}>
      <View style={[s.photo, { backgroundColor: c.tile }]}>
        {read?.photo ? <Image source={{ uri: read.photo }} contentFit="cover" transition={200} accessible={false} style={StyleSheet.absoluteFill} /> : state === 'opening' ? <Spinner color={c.onTile} /> : <Link2 size={24} color={c.onTile} strokeWidth={2.2} />}
      </View>
      <View style={s.words}>
        {!!name && <MovingView entering={appear}><Text variant="headline" numberOfLines={2}>{name}</Text></MovingView>}
        <Text variant={name ? 'subheadline' : 'headline'} color={name ? 'onSurfaceMuted' : 'onSurface'} numberOfLines={1}>{siteOf(url)}</Text>
      </View>
      <Touch accessibilityLabel={t('import_link_remove')} onPress={onRemove} style={s.remove}><X size={20} color={c.onSurfaceMuted} strokeWidth={2.4} /></Touch>
    </MovingView>
  );
}

const s = StyleSheet.create({
  form: { gap: 12 },
  field: { minHeight: 66, borderWidth: 1, borderRadius: CARD_RADIUS, borderCurve: 'continuous', paddingLeft: 18, paddingRight: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  link: { flex: 1, minHeight: 56, padding: 0 },
  paste: { minHeight: 46, borderRadius: 23, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: { borderWidth: 1, borderRadius: CARD_RADIUS, borderCurve: 'continuous', padding: 16 },
  text: { minHeight: 66, maxHeight: 160, padding: 0, textAlignVertical: 'top' },
  site: { borderWidth: 1, borderRadius: CARD_RADIUS, borderCurve: 'continuous', padding: 10, flexDirection: 'row', alignItems: 'center', gap: 14 },
  photo: { width: 64, height: 64, borderRadius: 14, borderCurve: 'continuous', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, gap: 2 },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  pair: { flexDirection: 'row', gap: 12 },
});
