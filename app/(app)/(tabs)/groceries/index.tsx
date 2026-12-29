import { useIsFocused } from 'expo-router';
import { ListChecks, ListX, PencilLine, Plus, ShoppingBasket, X } from 'lucide-react-native';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedRef, useReducedMotion } from 'react-native-reanimated';
import { MovingView } from '@/components/native/moving-view';
import { EmailQuestion, useAsksForEmail } from '@/components/account/email-question';
import { NotificationQuestion } from '@/components/account/notification-question';
import { AisleCard, CARD_HEAD, LEAVING } from '@/components/list/aisle-card';
import { arrange } from '@/components/list/arrange';
import { setArrived, useArrived } from '@/components/list/arrived';
import { PackQuestion } from '@/components/list/pack-question';
import { WaitingSign } from '@/components/list/waiting-sign';
import { DoneTile } from '@/components/native/empty-tile';
import { Pending } from '@/components/native/states';
import { useIsNothingPlanned } from '@/components/shopping/use-is-nothing-planned';
import { AisleSkeleton } from '@/components/ui/aisle-group';
import { Dock, DockButton, FieldButton, useDockHeight } from '@/components/ui/bars';
import { Empty } from '@/components/ui/empty';
import { BigButton } from '@/components/ui/options';
import { Notices, PageHeader, ProfileButton, usePagePull, usePageScroll, usePageTop } from '@/components/ui/page';
import { PopMenu } from '@/components/ui/pop-menu';
import { closeSwiped } from '@/components/ui/swipe';
import { useTimersHeight } from '@/components/ui/timers';
import { CARD_SPACE, MARGIN } from '@/constants/design';
import { appear, moving, vanish } from '@/constants/motion';
import { useClearBought, useLastChecked, useList, useListSeen } from '@/data/list';
import { findRow } from '@/data/list-rows';
import { useCatalog } from '@/data/products';
import { usePrepareShopping } from '@/data/shopping';
import { useAisles, useAreAislesKnown } from '@/hooks/use-aisles';
import { useGuide } from '@/hooks/use-guide';
import { useColors } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { showMessage } from '@/lib/message';
import { go, goToTab } from '@/lib/navigation';
import { useTabAgain } from '@/lib/tab-signals';

/** What to buy, in the order of the shop. */
export default function ListScreen() {
  const { t } = useTranslation(['common', 'list', 'shopping']);
  const c = useColors();
  const pageTop = usePageTop();
  const dock = useDockHeight({ hasDock: true, hasTabs: true }) + useTimersHeight();
  const isStill = useReducedMotion();
  const isFocused = useIsFocused();
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const { scrolled, onScroll } = usePageScroll();
  const { pot, refreshControl } = usePagePull(scrolled);
  const cards = useRef<Record<string, number>>({});
  const places = useRef<Record<string, number>>({});
  const heights = useRef({ content: 0, visible: 0 });

  const list = useList();
  const catalog = useCatalog();
  const aisles = useAisles();
  const areAislesKnown = useAreAislesKnown();
  const today = useToday();
  useListSeen(isFocused);
  usePrepareShopping(isFocused);
  const clear = useClearBought();
  const arrived = useArrived();
  const lastChecked = useLastChecked();

  const isNothingPlanned = useIsNothingPlanned();
  const shop = () => {
    if (isNothingPlanned) showMessage({ text: t('shopping:nothing_planned'), action: { label: t('tabs.menu'), onPress: () => goToTab('menu') } });
    else go.shopping();
  };
  const asksForEmail = useAsksForEmail();
  const isGuided = !!useGuide();
  const add = () => go.addItem('list');
  /** What stands over the search, so that the last things to buy can be moved above it. */
  const [notices, setNotices] = useState(0);
  /** The bought thing whose question was closed without an answer. */
  const [closed, setClosed] = useState<string>();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const closeMenu = () => setIsMenuOpen(false);

  const rows = list.data ?? [];
  const isReady = !!list.data && (!rows.length || areAislesKnown);
  const bought = findRow(rows, lastChecked);
  const groups = arrange(rows, aisles, today);
  const items = groups.flatMap((group) => group.items.map((item) => ({ ...item, card: group.aisle?.id ?? '' })));
  const isEmpty = isReady && items.length === 0;
  const isAllBought = items.length > 0 && items.every(({ row }) => row.checked_at);
  const isAnyBought = items.some(({ row }) => row.checked_at);

  const placeRow = (id: string, y: number) => { places.current[id] = y; };
  const scrollTo = (y: number) => scroll.current?.scrollTo({ y, animated: !isStill });
  useTabAgain('list', () => scrollTo(0));

  const first = items.find(({ row }) => row.product.id !== null && arrived.includes(row.product.id));
  const showArrived = useEffectEvent(() => {
    setArrived([]);
    if (!first) return;
    const furthest = Math.max(heights.current.content - heights.current.visible, 0);
    const place = (cards.current[first.card] ?? 0) + (places.current[first.row.id] ?? 0) - pageTop - CARD_HEAD;
    // The first thing of all is already seen from the top.
    scrollTo(first === items[0] ? 0 : Math.min(Math.max(place, 0), furthest));
  });
  // Once they are drawn and the screen above is gone.
  const canShow = isFocused && isReady && !!first;
  useEffect(() => {
    if (!canShow) return;
    const timer = setTimeout(showArrived, LEAVING);
    return () => clearTimeout(timer);
  }, [canShow]);

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      {pot}
      <Animated.ScrollView
        ref={scroll}
        refreshControl={refreshControl}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onTouchStart={closeSwiped}
        showsVerticalScrollIndicator={false}
        onLayout={(event) => { heights.current.visible = event.nativeEvent.layout.height; }}
        onContentSizeChange={(_, height) => { heights.current.content = height; }}
        contentContainerStyle={[s.content, { paddingTop: pageTop, paddingBottom: dock + notices }]}
      >
        {!isReady ? (
          <Pending query={list.data ? catalog : list} what={t('list:not_loaded')} skeleton={<AisleSkeleton hasCircles />} />
        ) : (
          groups.map((group) => {
            const id = group.aisle?.id ?? '';
            return (
              <AisleCard
                key={id}
                group={group}
                arrived={arrived}
                onPlace={(y) => { cards.current[id] = y; }}
                onRowPlace={placeRow}
              />
            );
          })
        )}
        {isReady && isAnyBought && (
          <MovingView entering={appear} exiting={vanish} layout={moving} style={s.over}>
            {isAllBought && <View accessible accessibilityRole="image" accessibilityLabel={t('list:all_bought')} style={s.done}><DoneTile symbol="list" /></View>}
            <BigButton isQuiet text={t('list:clear_bought')} Icon={ListX} onPress={clear} />
          </MovingView>
        )}
        {isEmpty && (
          <MovingView entering={appear} style={{ flexGrow: 1 }}>
            <Empty isNew Icon={ShoppingBasket} text={t('list:empty')}>
              {/* Somebody new has something else to do first. */}
              {!(isGuided && isNothingPlanned) && <BigButton text={t('shopping:buy')} Icon={ListChecks} onPress={shop} />}
            </Empty>
          </MovingView>
        )}
      </Animated.ScrollView>
      <PageHeader tab="list" title={t('tabs.list')} scrolled={scrolled} right={<><WaitingSign /><ProfileButton /></>} />
      <Notices bottom={dock - 12} onHeight={setNotices}>
        {isGuided ? null : bought?.checked_at && bought.ask_pack ? (
          closed !== bought.id && <PackQuestion row={bought} onClose={() => setClosed(bought.id)} />
        ) : (
          asksForEmail ? <EmailQuestion /> : <NotificationQuestion />
        )}
      </Notices>
      <Dock hasTabs isDimmed={isMenuOpen}>
        <FieldButton placeholder={t('list:add_example')} onPress={add} />
        {/* On an empty List shopping has its own big button. */}
        <DockButton isRaised label={t(isMenuOpen ? 'close' : 'list:add')} Icon={isMenuOpen ? X : Plus} isMain={!isEmpty} onPress={isMenuOpen ? closeMenu : isEmpty ? add : () => setIsMenuOpen(true)} />
      </Dock>
      <PopMenu
        hasTabs
        isOpen={isMenuOpen}
        onClose={closeMenu}
        options={[
          { name: t('shopping:buy'), Icon: ListChecks, onPress: shop },
          // What is used most is the nearest to the thumb.
          { name: t('list:add'), Icon: PencilLine, onPress: add },
        ]}
      />
    </View>
  );
}

const s = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: MARGIN, gap: CARD_SPACE },
  over: { alignItems: 'center', gap: 28, paddingVertical: 12 },
  done: { paddingTop: 12 },
});
