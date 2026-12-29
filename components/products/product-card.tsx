import { useRootNavigationState } from 'expo-router';
import { Ellipsis, History, RotateCcw, SlidersHorizontal } from 'lucide-react-native';
import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { ErrorLine } from '@/components/native/error-line';
import { FloatingView } from '@/components/native/moving-view';
import { Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { Dishes } from '@/components/products/card-parts';
import { HomeCard } from '@/components/products/home-card';
import { leaveCard, pathOf, type Screens, takeLeftCard } from '@/components/products/left-cards';
import { ListCard } from '@/components/products/list-card';
import { AisleIcon } from '@/components/ui/aisle-icon';
import { TopButton } from '@/components/ui/bars';
import { type Option, OptionRows } from '@/components/ui/options';
import { BottomSheet } from '@/components/ui/sheet';
import { SheetHeader } from '@/components/ui/sheet-title';
import { OTHER } from '@/constants/aisles';
import { MARGIN } from '@/constants/design';
import { appear, grow, shrink, vanish } from '@/constants/motion';
import { useHome } from '@/data/home';
import { useList } from '@/data/list';
import { findRow, mealsAhead, nameOf } from '@/data/list-rows';
import { useKeptProduct, useProduct, useProducts, useRestoreProduct } from '@/data/products';
import { useRecipe } from '@/data/recipes';
import { formatRelativeDay } from '@/date-tools';
import { useAisles } from '@/hooks/use-aisles';
import { useBackButton } from '@/hooks/use-back-button';
import { useColors } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { errorMessage } from '@/i18n/error-messages';
import { showMessage } from '@/lib/message';
import { go } from '@/lib/navigation';
import { closeProduct, type OpenedProduct, openProduct, useOpenedProduct } from '@/lib/opened-product';

export function ProductCard() {
  const opened = useOpenedProduct();
  const [shown, setShown] = useState({ opened, opening: 0, isFrozen: false, isMenuOpen: false });
  if (opened && opened !== shown.opened) {
    setShown({ opened, opening: shown.opening + 1, isFrozen: opened.from === 'home' && !!opened.isFrozen, isMenuOpen: false });
  }
  const { opening, isMenuOpen } = shown;
  const card = useCardOf(opened, opening);
  const setMenuOpen = (isOpen: boolean) => setShown((now) => ({ ...now, isMenuOpen: isOpen }));
  const leave = (open: () => void) => {
    if (!opened) return;
    leaveCard(opened.from === 'home' ? { ...opened, isFrozen: shown.isFrozen } : opened, card.id);
    setMenuOpen(false);
    closeProduct();
    open();
  };
  const isFrozen = shown.isFrozen || (opened?.from === 'recipe' && card.item?.fresh === 0 && card.item.frozen !== 0);
  const parts = opened && { opened, card, isFrozen, isMenuOpen, onMenu: setMenuOpen };
  return (
    <>
      <CardReturn />
      <BottomSheet isOpen={!!opened} onClose={closeProduct} header={parts && <Header key={opening} {...parts} />}>
        {parts && <Content key={opening} {...parts} onFrozen={(next) => setShown((now) => ({ ...now, isFrozen: next }))} onLeave={leave} />}
      </BottomSheet>
    </>
  );
}

function CardReturn() {
  const opened = useOpenedProduct();
  const screens = useRootNavigationState() as Screens;
  const here = pathOf(screens).join('/');
  const [last, setLast] = useState({ opened, here });
  if (opened && opened !== last.opened) setLast({ opened, here });
  const onMove = useEffectEvent(() => {
    const back = takeLeftCard(screens);
    if (back) openProduct(back);
    else if (opened && last.here !== here) closeProduct();
  });
  useEffect(() => onMove(), [here]);
  return null;
}

function useSeen<T>(value: T | undefined, opening: number) {
  const [last, setLast] = useState({ value, opening });
  if (opening !== last.opening || (value !== undefined && value !== last.value)) setLast({ value, opening });
  return last.value;
}

function useCardOf(opened: OpenedProduct | undefined, opening: number) {
  const { t } = useTranslation('errors');
  const { data: rows } = useList();
  const home = useHome();
  const isOnList = opened?.from === 'list';
  const found = isOnList ? findRow(rows ?? [], opened.rowId) : undefined;
  const row = useSeen(found, opening);
  const id = isOnList ? (row?.product.id ?? null) : (opened?.productId ?? null);
  const { data: current } = useProduct(id ?? 0);
  const product = useSeen(current ?? undefined, opening);
  const item = home.data?.find((one) => one.product.id === id);
  const meals = useSeen(item, opening)?.meals;
  const { data: recipe } = useRecipe(opened?.from === 'recipe' ? opened.recipeId : 0);
  const ingredient = opened?.from === 'recipe' ? recipe?.ingredients.find((one) => one.id === opened.ingredientId) : undefined;

  const isRowGone = isOnList && !!rows && !found;
  const closeGone = useEffectEvent(() => {
    if (row) showMessage({ text: t('not_found') });
    closeProduct();
  });
  useEffect(() => {
    if (isRowGone) closeGone();
  }, [isRowGone]);
  return { id, row, home, item, product, isProductGone: id !== null && current === null, ingredient, meals: (isOnList ? row?.meals : meals) ?? [] };
}

type PartProps = { opened: OpenedProduct; card: ReturnType<typeof useCardOf>; isFrozen: boolean; isMenuOpen: boolean; onMenu: (isOpen: boolean) => void };
function Header({ opened, card: { id, row, item, product, ingredient }, isFrozen, isMenuOpen, onMenu }: PartProps) {
  const { t } = useTranslation('products');
  const { t: tCommon } = useTranslation();
  const today = useToday();
  const aisles = useAisles();
  const known = product ?? row?.product ?? item?.product ?? ingredient?.product;
  const aisle = known?.aisle ?? OTHER;
  const name = (row ? nameOf(row) : known?.name.trim()) ?? '';
  const isThere = !!item && item[isFrozen ? 'frozen' : 'fresh'] !== 0;
  const bought = opened.from !== 'list' && isThere ? (item.last_bought_on ?? item.since) : null;
  return (
    <SheetHeader
      title={name}
      icon={<AisleIcon isLarge aisle={aisle} />}
      button={id !== null && product && <TopButton label={isMenuOpen ? t('card.close_menu') : tCommon('more')} Icon={Ellipsis} onPress={() => onMenu(!isMenuOpen)} />}
      onClose={closeProduct}
    >
      <Text variant="subheadline" color="onSurfaceMuted">
        {bought ? t('card.bought_on', { day: formatRelativeDay(bought, today, tCommon) }) : (aisles.find((one) => one.id === aisle)?.name ?? ' ')}
      </Text>
    </SheetHeader>
  );
}

type ContentProps = PartProps & { onFrozen: (isFrozen: boolean) => void; onLeave: (open: () => void) => void };
function Content({ opened, card: { id, row, home, item, product, isProductGone, ingredient, meals }, isFrozen, onFrozen, isMenuOpen, onMenu, onLeave }: ContentProps) {
  const { t } = useTranslation(['products', 'home']);
  const today = useToday();
  const products = useProducts();
  const dishes = opened.from !== 'recipe' && <Dishes meals={mealsAhead({ meals }, today)} onOpen={(recipeId) => onLeave(() => go.recipe(recipeId))} />;

  const content = () => {
    if (opened.from === 'list') return row && <ListCard row={row} onDone={closeProduct}>{dishes}</ListCard>;
    if (isProductGone) return <Gone opened={opened} />;
    if (!product) return <Pending isSmall query={products} what={t('not_loaded')} />;
    if (!home.data) return <Pending isSmall query={home} what={t('stock_not_loaded')} />;
    return (
      <HomeCard
        product={product}
        item={item}
        isFrozen={isFrozen}
        onFrozen={onFrozen}
        ingredient={opened.from === 'recipe' ? (ingredient ?? { quantity: null, unit: null }) : undefined}
      >
        {dishes}
      </HomeCard>
    );
  };
  return (
    <View style={s.body}>
      {content()}
      {isMenuOpen && id !== null && (
        <Menu
          onClose={() => onMenu(false)}
          options={[
            { name: t('settings'), Icon: SlidersHorizontal, onPress: () => onLeave(() => go.productSettings(id)) },
            { name: t('home:history'), Icon: History, onPress: () => onLeave(() => go.productHistory(id)) },
          ]}
        />
      )}
    </View>
  );
}

function Gone({ opened }: { opened: Exclude<OpenedProduct, { from: 'list' }> }) {
  const { t } = useTranslation('products');
  const { productId } = opened;
  const query = useKeptProduct(productId);
  const restore = useRestoreProduct();
  const keptId = query.data?.id;
  const goToKept = useEffectEvent(() => {
    if (keptId) openProduct({ ...opened, productId: keptId });
  });
  useEffect(() => goToKept(), [keptId]);
  if (query.data === undefined) return <Pending isSmall query={query} what={t('not_loaded')} />;
  if (query.data) return null;
  return (
    <>
      {restore.error && <ErrorLine isLarge>{errorMessage(restore.error, t)}</ErrorLine>}
      <OptionRows options={[{ name: t('bring_back'), Icon: RotateCcw, onPress: () => !restore.isPending && restore.mutate(productId) }]} />
    </>
  );
}

function Menu({ onClose, options }: { onClose: () => void; options: Option[] }) {
  const { t } = useTranslation('products');
  const c = useColors();
  useBackButton(true, onClose);
  return (
    <View accessibilityViewIsModal onAccessibilityEscape={onClose} style={StyleSheet.absoluteFill}>
      <FloatingView entering={appear} exiting={vanish} style={[StyleSheet.absoluteFill, { backgroundColor: c.pageCover }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('card.close_menu')} onPress={onClose} style={s.fill} />
      </FloatingView>
      <FloatingView entering={grow} exiting={shrink} style={s.menu}>
        <OptionRows options={options} />
      </FloatingView>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  body: { paddingHorizontal: MARGIN, paddingTop: 16, gap: 28 },
  menu: { position: 'absolute', top: 0, right: MARGIN, width: 240, transformOrigin: 'right top' },
});
