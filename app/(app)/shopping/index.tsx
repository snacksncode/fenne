import { useNavigation } from 'expo-router';
import { CalendarDays, ChevronDown, ShoppingBasket, Utensils } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedRef, useReducedMotion } from 'react-native-reanimated';
import { setArrived } from '@/components/list/arrived';
import { DoneTile } from '@/components/native/empty-tile';
import { GlassTouch } from '@/components/native/glass-touch';
import { Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { useOnce } from '@/components/native/use-once';
import { inGroups } from '@/components/shopping/amounts';
import { type RowView, ShoppingRow, ShoppingSkeleton } from '@/components/shopping/shopping-row';
import { Until } from '@/components/shopping/until';
import { BackButton, useTabsBottom } from '@/components/ui/bars';
import { Empty } from '@/components/ui/empty';
import { Footer, useFooterHeight } from '@/components/ui/footer';
import { GroupTitle } from '@/components/ui/group-title';
import { KeyboardScroll } from '@/components/ui/keyboard-scroll';
import { BigButton } from '@/components/ui/options';
import { PageHeader, usePageScroll, usePageTop } from '@/components/ui/page';
import { BottomSheet } from '@/components/ui/sheet';
import { SheetTitle } from '@/components/ui/sheet-title';
import { Timers, useTimersHeight } from '@/components/ui/timers';
import { MARGIN, TITLED_SPACE } from '@/constants/design';
import { useCatalog } from '@/data/products';
import { useSaveShopping, useShopping, useShoppingChanges } from '@/data/shopping';
import type { ShoppingLine } from '@/data/shopping-lines';
import { formatDayRange, formatShortDayRange } from '@/date-tools';
import { useAisles, useAreAislesKnown } from '@/hooks/use-aisles';
import { useInParts } from '@/hooks/use-in-parts';
import { useColors } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { finishGuide } from '@/lib/guide';
import { haptics } from '@/lib/haptics';
import { hideMessage, showError } from '@/lib/message';
import { backToTab } from '@/lib/navigation';

/** How long a row unfolds, and a moment more. */
const UNFOLDED = 280;
/** Rows, a bit more than one screen of them. */
const PART = 8;

function PeriodPill({ until, onPress }: { until: string; onPress: () => void }) {
  const { t, i18n } = useTranslation('shopping');
  const c = useColors();
  const today = useToday();
  return (
    <GlassTouch accessibilityLabel={t('until', { days: formatDayRange(today, until, i18n.language) })} onPress={onPress} style={s.period}>
      <Text variant="section" maxFontSizeMultiplier={1.2}>{formatShortDayRange(today, until, i18n.language)}</Text>
      <ChevronDown size={14} color={c.onSurface} strokeWidth={2.6} />
    </GlassTouch>
  );
}

/** What the planned meals need: what is missing and what is already at home. Nothing is saved before "Dodaj na Listę". */
export default function ShoppingScreen() {
  const { t } = useTranslation(['shopping', 'common']);
  const c = useColors();
  const navigation = useNavigation();
  const pageTop = usePageTop();
  const bottom = useTabsBottom();
  const footer = useFooterHeight();
  const timers = useTimersHeight();
  const { height } = useWindowDimensions();
  const isStill = useReducedMotion();
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const { scrolled, onScroll } = usePageScroll();

  const catalog = useCatalog();
  const aisles = useAisles().map(({ id }) => id);
  const areAislesKnown = useAreAislesKnown();
  const live = useShopping();
  const { setUntil, toggle, setHome, setBuy } = useShoppingChanges();
  const save = useSaveShopping();
  const { isUnfinished } = live;
  const [isSending, setIsSending] = useState(false);
  // Saving counts everything again and starts a new shopping, which must not flash on the way out. It also stays after a
  // lost answer, because then the same has to be sent once more.
  const [saved, setSaved] = useState<typeof live>();
  const { until, planned, items, hasAnswers, canSave, query } = ((isSending || isUnfinished) && saved) || live;
  const [isChoosing, setIsChoosing] = useState(false);
  const [opened, setOpened] = useState<number>();

  const isReady = !!items && areAislesKnown;
  const { missing, reminded, atHome } = inGroups(items ?? [], aisles);
  const lines = [...missing, ...reminded, ...atHome];
  const drawn = useInParts(lines.length, PART);
  const isNoMeals = isReady && lines.length === 0 && planned !== 'here';

  const open = (id: number | undefined, row: RowView | null) => {
    // A number that is being written is saved first.
    Keyboard.dismiss();
    setOpened(id);
    if (id === undefined) return;
    setTimeout(() => {
      row?.measureInWindow((_x: number, y: number, _width: number, rowHeight: number) => {
        const hidden = y + rowHeight - (height - footer - timers - 16);
        if (hidden > 0) scroll.current?.scrollTo({ y: scrolled.get() + hidden, animated: !isStill });
      });
    }, UNFOLDED);
  };
  const tick = (line: ShoppingLine) => {
    haptics.check();
    Keyboard.dismiss();
    toggle(line);
  };
  const choosePeriod = () => {
    if (isSending) return;
    Keyboard.dismiss();
    setIsChoosing(true);
  };

  const addToList = useOnce(async () => {
    Keyboard.dismiss();
    hideMessage();
    setSaved((last) => (isUnfinished && last) || live);
    setIsSending(true);
    setArrived(lines.filter(({ isChosen, row }) => isChosen && !row).map(({ product }) => product.id));
    try {
      await save.mutateAsync();
      haptics.done();
      finishGuide();
      // Somebody who has gone elsewhere in the meantime stays there.
      if (navigation.isFocused()) return backToTab('list');
    } catch (error) {
      setArrived([]);
      showError(error, t, { what: t('not_saved') });
    }
    setIsSending(false);
  });

  /** `from` is how many rows stand before it. */
  const group = (kind: 'list' | 'reminder' | 'home', title: string, inGroup: ShoppingLine[], from: number) =>
    inGroup.length > 0 && from < drawn && (
      <View>
        <GroupTitle kind={kind}>{title}</GroupTitle>
        {/* What is touched during the saving would be saved without being seen. */}
        <View pointerEvents={isSending ? 'none' : 'auto'} style={{ gap: 12 }}>
          {inGroup.slice(0, drawn - from).map((line) => (
            <ShoppingRow key={line.product.id} line={line} isOpen={opened === line.product.id} onToggle={tick} onOpen={open} onHome={setHome} onBuy={setBuy} />
          ))}
        </View>
      </View>
    );

  const hasButton = !isNoMeals && (!isReady || lines.length > 0 || isUnfinished);
  const under = hasButton ? footer : bottom;
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <KeyboardScroll
        ref={scroll}
        onScroll={onScroll}
        // The button stays under the keyboard.
        covered={under}
        contentContainerStyle={[s.content, { paddingTop: pageTop, paddingBottom: under + timers + (hasButton ? 24 : 0) }]}
      >
        {!isReady ? (
          <Pending
            // Another day starts without the failure of the previous one.
            key={until}
            query={items ? catalog : query}
            what={t('not_loaded')}
            skeleton={<ShoppingSkeleton />}
          />
        ) : isNoMeals ? (
          <Empty isNew Icon={planned === 'later' ? CalendarDays : Utensils} text={t(planned === 'later' ? 'no_meals' : 'nothing_planned')}>
            {planned === 'later' ? (
              <BigButton text={t('choose_days')} Icon={CalendarDays} onPress={choosePeriod} />
            ) : (
              <BigButton text={t('common:tabs.menu')} Icon={Utensils} onPress={() => backToTab('menu')} />
            )}
          </Empty>
        ) : (
          <>
            {group('list', t('for_meals'), missing, 0)}
            {missing.length + reminded.length === 0 && (
              <View accessible accessibilityRole="image" accessibilityLabel={t('nothing_to_buy')} style={[s.done, atHome.length === 0 && s.alone]}><DoneTile symbol="list" /></View>
            )}
            {group('reminder', t('reminders'), reminded, missing.length)}
            {group('home', t('at_home'), atHome, missing.length + reminded.length)}
          </>
        )}
      </KeyboardScroll>
      <PageHeader isCompact title={t('buy')} scrolled={scrolled} left={<BackButton />} right={until && <PeriodPill until={until} onPress={choosePeriod} />} />
      {hasButton && (
        <Footer>
          <BigButton
            text={t('add')}
            Icon={ShoppingBasket}
            isOff={!isReady || !(isUnfinished || hasAnswers || lines.some(({ isChosen }) => isChosen))}
            isBusy={isSending || (isReady && !canSave)}
            onPress={addToList}
            style={{ flex: 1 }}
          />
        </Footer>
      )}
      <Timers bottom={under} />
      <BottomSheet isOpen={isChoosing} onClose={() => setIsChoosing(false)} header={<SheetTitle>{t('until_when')}</SheetTitle>}>
        {until && (
          <Until
            until={until}
            onChange={(day) => {
              setUntil(day);
              setOpened(undefined);
              setIsChoosing(false);
            }}
          />
        )}
      </BottomSheet>
    </View>
  );
}

const s = StyleSheet.create({
  content: { flexGrow: 1, gap: TITLED_SPACE, paddingHorizontal: MARGIN },
  done: { alignItems: 'center', justifyContent: 'center', paddingVertical: 28 },
  alone: { flex: 1 },
  period: { minHeight: 44, borderRadius: 22, paddingLeft: 13, paddingRight: 9, flexDirection: 'row', alignItems: 'center', gap: 3 },
});
