import { Import, Pencil, RefreshCw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MovingView } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { ImportForm } from '@/components/recipes/import-form';
import { ImportProgress } from '@/components/recipes/import-progress';
import { PageView } from '@/components/recipes/page-view';
import { useImporting } from '@/components/recipes/use-importing';
import { CloseButton } from '@/components/ui/bars';
import { BigButton } from '@/components/ui/options';
import { MARGIN } from '@/constants/design';
import { appear, moving, vanish } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';

/** A link, a text or photos. What comes out is a new recipe to correct, open in its usual form. As high as its content, for a low sheet. */
export default function ImportRecipeScreen() {
  const { t } = useTranslation(['recipes', 'common']);
  const c = useColors();
  const { bottom } = useSafeAreaInsets();
  const importing = useImporting();
  const { page, stage, problem, isRefused, canRetry, canImport } = importing;

  // On iOS the sheet keeps the place of the line at the bottom of the phone by itself.
  const paddingBottom = Platform.OS === 'android' ? Math.max(bottom, 16) + 12 : bottom > 0 ? 4 : 16;
  const isOnPage = stage === 'page';
  const isWaiting = stage === 'opening' || stage === 'reading';
  return (
    <Pressable accessible={false} focusable={false} onPress={Keyboard.dismiss} style={[s.page, { backgroundColor: c.page, paddingBottom }]}>
      <View style={s.header}>
        <Text accessibilityRole="header" variant="title2" numberOfLines={2} style={{ flex: 1 }}>{t(isOnPage ? (importing.hasPart ? 'import_show_all' : 'import_go_to_recipe') : isWaiting ? 'import_doing' : 'import_title')}</Text>
        <CloseButton />
      </View>
      {page && page.state !== 'failed' && (
        <PageView key={page.url} url={page.url} isShown={isOnPage} onRead={importing.onRead} onChosen={importing.onChosen} onNeedsPerson={importing.onNeedsPerson} onLeave={importing.onLeave} onFail={importing.onUnreachable} />
      )}
      {isWaiting && <MovingView entering={appear}><ImportProgress importing={importing} /></MovingView>}
      {!stage && (
        <>
          <ImportForm importing={importing} />
          {!!problem && <MovingView entering={appear} exiting={vanish}><Text accessibilityLiveRegion="polite" variant="section" color="danger" style={{ textAlign: 'center' }}>{problem}</Text></MovingView>}
          <MovingView layout={moving} style={s.answers}>
            <BigButton text={t(canRetry ? 'common:try_again' : 'import')} Icon={canRetry ? RefreshCw : Import} isOff={!canImport} onPress={importing.start} />
            {/* There is always a way out of here. */}
            {isRefused && <BigButton isQuiet text={t('import_by_hand')} Icon={Pencil} onPress={importing.writeByHand} />}
          </MovingView>
        </>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  page: { paddingHorizontal: MARGIN, paddingTop: 24, gap: 24 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  answers: { gap: 10 },
});
