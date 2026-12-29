import { useNavigation } from 'expo-router';
import { BadgeCheck, Bell, CalendarClock, ChevronDown, ChevronRight, House, type LucideIcon, Merge, Package, PackageOpen, Pencil, Trash2 } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Pending } from '@/components/native/states';
import { GlassTouch } from '@/components/native/glass-touch';
import { Spinner } from '@/components/native/spinner';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { useAmounts, useAmountWords } from '@/components/products/amounts';
import { Few } from '@/components/products/card-parts';
import { ChoiceRow, ChoiceRows } from '@/components/products/choice-row';
import { forgetProduct } from '@/components/products/left-cards';
import { sidesOf } from '@/components/products/conversion-sides';
import { Conversions, DaysForm, NameForm, PackSettings } from '@/components/products/settings-forms';
import { useGoToKept } from '@/components/products/use-go-to-kept';
import { useSaveProduct } from '@/components/products/use-save-product';
import { DishThumbnail } from '@/components/ui/dish-photo';
import { AisleIcon } from '@/components/ui/aisle-icon';
import { GroupTitle } from '@/components/ui/group-title';
import { LineRow } from '@/components/ui/line-row';
import { OptionRows } from '@/components/ui/options';
import { Page } from '@/components/ui/page';
import { Chosen } from '@/components/ui/chosen';
import { Dropdown } from '@/components/ui/dropdown';
import { Pill } from '@/components/ui/pill';
import { Chips } from '@/components/ui/rows';
import { Switch } from '@/components/ui/switch';
import { BottomSheet } from '@/components/ui/sheet';
import { SheetHeader } from '@/components/ui/sheet-title';
import { MARGIN, TITLED_SPACE } from '@/constants/design';
import {
  useCatalog,
  useConversions,
  useDeleteProduct,
  useMergeProducts,
  useRestoreProduct,
  useSplitProduct,
  type BaseUnit,
  type ProductChanges,
  type ProductDTO,
} from '@/data/products';
import { type RecipeDTO, useRecipes } from '@/data/recipes';
import { useAisles } from '@/hooks/use-aisles';
import { useAttempt } from '@/hooks/use-attempt';
import { useColors } from '@/hooks/use-styles';
import { tidy } from '@/lib/amount';
import { showMessage } from '@/lib/message';
import { go, leave } from '@/lib/navigation';

const SLIDE_TIME = 500;
const SHELF_DAYS = [7, 14, 30, 60, 0];
const UNITS: BaseUnit[] = ['g', 'ml', 'szt.'];

/** What a sheet is for. Its title has the same name. */
type Kind = 'name' | 'aisle' | 'pack' | 'conversions' | 'shelf_other';

/** What is true about the product everywhere, unlike the amount to buy on the list. It looks like the rest of its card. */
export function ProductSettings({ product }: { product: ProductDTO }) {
  const { t } = useTranslation('products');
  const c = useColors();
  const { write } = useAmountWords();
  const { format, shelfTime } = useAmounts();
  const attempt = useAttempt();
  const { save, shown } = useSaveProduct(product);
  const catalog = useCatalog();
  const aisles = useAisles();
  const conversions = useConversions(shown);
  const { data: recipes = [] } = useRecipes();
  const [sheet, setSheet] = useState<{ kind: Kind; isOpen: boolean; opening: number }>({ kind: 'name', isOpen: false, opening: 0 });
  const open = (kind: Kind) => setSheet((now) => ({ kind, isOpen: true, opening: now.opening + 1 }));
  const close = () => setSheet((now) => ({ ...now, isOpen: false }));

  const { id } = product;
  const name = product.name.trim();
  const { aisle, unit, pack_size, keep_days } = shown;
  const aisleName = aisles.find((one) => one.id === aisle)?.name;
  const usedIn = recipes.filter(({ ingredients }) => ingredients.some((one) => one.product.id === id));

  /** For a choice that closes its sheet at once. What could not be saved is said on the screen. */
  const change = (label: string, changes: ProductChanges) => {
    close();
    if (Object.entries(changes).every(([key, value]) => shown[key as keyof ProductChanges] === value)) return;
    void attempt(() => save(changes), t('not_saved', { name: label }));
  };

  const { otherNames, separate, separating } = useOtherNames(product);
  const { removeProduct, isRemoving } = useRemoveProduct(product);

  /** An amount that opens its sheet, or `ask` for one. */
  const value = (kind: Kind, label: string, amount: string | undefined, { ask, isFirst = true, Icon }: { ask?: string; isFirst?: boolean; Icon?: LucideIcon }) => (
    <LineRow key={label} label={`${label}, ${amount ?? ask}`} isFirst={isFirst} isStacked onPress={() => open(kind)}>
      <Label Icon={Icon} color={c.packIcon}>{label}</Label>
      <Pill canChange amount={amount} ask={ask} style={s.pill} />
    </LineRow>
  );
  const yesOrNo = (key: 'ask_pack' | 'shows_at_home' | 'always_have' | 'remind', Icon: LucideIcon, color: string, isFirst: boolean) => (
    <LineRow label={t(key)} isFirst={isFirst} isOn={shown[key]} onPress={() => change(t(key), { [key]: !shown[key] })}>
      <Label Icon={Icon} color={color}>{t(key)}</Label>
      <Switch isOn={shown[key]} onChange={(isOn) => change(t(key), { [key]: isOn })} />
    </LineRow>
  );

  const days = keep_days === null || SHELF_DAYS.includes(keep_days) ? SHELF_DAYS : [keep_days, ...SHELF_DAYS];
  const form = { product: shown, save, onDone: close };
  const inSheet = {
    name: () => <NameForm {...form} />,
    aisle: () =>
      aisles.length > 0 ? (
        <ChoiceRows>
          {aisles.map((one) => <ChoiceRow key={one.id} name={one.name} leading={<AisleIcon aisle={one.id} />} isChosen={one.id === aisle} onPress={() => change(t('aisle'), { aisle: one.id })} />)}
        </ChoiceRows>
      ) : (
        <Pending isSmall query={catalog} what={t('aisles_not_loaded')} />
      ),
    pack: () => <PackSettings {...form} />,
    conversions: () => <Conversions product={shown} save={save} />,
    shelf_other: () => <DaysForm {...form} />,
  } satisfies Record<Kind, () => ReactNode>;

  return (
    <Page
      title={t('settings')}
      smallTitle={name}
      contentStyle={s.content}
      floating={
        <BottomSheet
          isOpen={sheet.isOpen}
          onClose={close}
          header={<SheetHeader title={t(sheet.kind)} onClose={close} />}
        >
          <View key={sheet.opening}>{inSheet[sheet.kind]()}</View>
        </BottomSheet>
      }
    >
      <View style={s.top}>
        <Touch accessibilityElementsHidden importantForAccessibility="no-hide-descendants" onPress={() => open('aisle')}><AisleIcon isLarge aisle={aisle} /></Touch>
        <View style={[s.fill, s.names]}>
          <Touch accessibilityLabel={`${t('name')}, ${name}`} onPress={() => open('name')} style={s.name}>
            <Text variant="title" style={s.shrink}>{name}</Text>
            <Pencil size={18} color={c.onSurfaceFaint} strokeWidth={2.2} style={s.pencil} />
          </Touch>
          <Touch accessibilityLabel={aisleName ? `${t('aisle')}, ${aisleName}` : t('aisle')} onPress={() => open('aisle')} style={s.aisle}>
            <Text variant="subheadline" color="onSurfaceMuted" style={s.shrink}>{aisleName ?? ' '}</Text>
            <ChevronDown size={18} color={c.onSurfaceFaint} strokeWidth={2.5} />
          </Touch>
        </View>
      </View>

      <View>
        <GroupTitle kind="unit">{t('unit')}</GroupTitle>
        {/* The chips have the margin of a sheet. */}
        <View style={s.wide}>
          <Chips
            options={UNITS}
            chosen={unit}
            nameOf={(one) => (one === 'szt.' ? t('pieces') : one)}
            // 200 g are not 200 pieces, so the server forgets the size too.
            onChoose={(one) => one !== unit && change(t('unit'), { unit: one, pack_size: null })}
          />
        </View>
        <View style={[s.under, { borderColor: c.divider }]}>
          {value('pack', t('pack'), pack_size ? write(tidy({ count: pack_size, unit })) : undefined, { ask: t('pack_add'), Icon: Package })}
          {unit !== 'szt.' && !pack_size && yesOrNo('ask_pack', PackageOpen, c.packIcon, false)}
        </View>
      </View>

      <View>
        <GroupTitle kind="conversions" isOverLines>{t('conversions')}</GroupTitle>
        {conversions.map((conversion, index) => {
          const { of, amount } = sidesOf(conversion);
          return value('conversions', format(of.count, of.unit), write(amount), { isFirst: index === 0 });
        })}
        {conversions.length === 0 && value('conversions', t('conversions_new'), undefined, { ask: t('conversions_add') })}
      </View>

      <View>
        <GroupTitle kind="home" isOverLines>{t('card.at_home')}</GroupTitle>
        {yesOrNo('shows_at_home', House, c.goodIcon, true)}
        {yesOrNo('always_have', BadgeCheck, c.goodIcon, false)}
        {yesOrNo('remind', Bell, c.reminderIcon, false)}
        <Dropdown
          options={[
            { name: t('shelf_as_aisle'), isChosen: keep_days === null, onPress: () => change(t('shelf'), { keep_days: null }) },
            ...days.map((one) => ({ name: shelfTime(one), isChosen: one === keep_days, onPress: () => change(t('shelf'), { keep_days: one }) })),
            { name: t('shelf_other'), onPress: () => open('shelf_other') },
          ]}
        >
          {(openMenu, isMenuOpen) => (
            <LineRow label={`${t('shelf')}, ${shelfTime(shown.shelf_days)}`} isFirst={false} isStacked onPress={openMenu}>
              <Label Icon={CalendarClock} color={c.reminderIcon}>{t('shelf')}</Label>
              <Chosen isOpen={isMenuOpen}>{shelfTime(shown.shelf_days)}</Chosen>
            </LineRow>
          )}
        </Dropdown>
      </View>

      <Few title={t('in_recipes')} items={usedIn}>{(recipe, isFirst) => <InRecipe key={recipe.id} recipe={recipe} isFirst={isFirst} />}</Few>

      {otherNames.length > 0 && (
        <View>
          <GroupTitle kind="names" isOverLines>{t('names')}</GroupTitle>
          {otherNames.map((other, index) => (
            <View key={other} style={[s.other, { borderTopWidth: index === 0 ? 0 : 1, borderColor: c.divider }]}>
              <Text variant="headline" numberOfLines={2} style={s.fill}>{other.trim()}</Text>
              {separating === other ? (
                <Spinner />
              ) : (
                <GlassTouch accessibilityLabel={`${t('split')}: ${other.trim()}`} disabled={!!separating} onPress={() => void separate(other)} hitSlop={4} tint={c.control} edge={c.cardOutline} style={s.split}>
                  <Text variant="section" color="onControl">{t('split')}</Text>
                </GlassTouch>
              )}
            </View>
          ))}
        </View>
      )}

      <View style={s.options}>
        <OptionRows options={[{ name: t('merge'), Icon: Merge, onPress: () => go.mergeProduct(id) }]} />
        <OptionRows options={[{ name: t('delete'), Icon: Trash2, isDestructive: true, onPress: () => !isRemoving && void removeProduct() }]} />
      </View>
    </Page>
  );
}

/** What a row is about, with its sign. */
const Label = ({ Icon, color, children }: { Icon?: LucideIcon; color: string; children: string }) => (
  <View style={s.words}>
    {Icon && <Icon size={20} color={color} strokeWidth={2.2} />}
    <Text variant="headline" numberOfLines={2} style={s.shrink}>{children}</Text>
  </View>
);

function InRecipe({ recipe, isFirst }: { recipe: RecipeDTO; isFirst: boolean }) {
  const c = useColors();
  return (
    <LineRow label={recipe.name.trim()} isFirst={isFirst} isTall onPress={() => go.recipe(recipe.id)}>
      <Text variant="headline" style={s.fill}>{recipe.name.trim()}</Text>
      <DishThumbnail recipe={recipe} />
      <ChevronRight size={20} color={c.onSurfaceFaint} strokeWidth={2.5} style={s.arrow} />
    </LineRow>
  );
}

/** The names that came from merging. Each can be a product of its own again. */
function useOtherNames({ id, name, names }: ProductDTO) {
  const { t } = useTranslation('products');
  const attempt = useAttempt();
  const split = useSplitProduct();
  const merge = useMergeProducts();
  const goToKept = useGoToKept();
  const separate = (other: string) =>
    attempt(async () => {
      const [, separated] = await split.mutateAsync({ id, name: other });
      const joinAgain = async () => {
        const kept = await merge.mutateAsync({ id, otherId: separated.id });
        if (kept.id !== id) goToKept(id, kept.id, 'settings');
      };
      showMessage({ text: t('split_done', { name: other.trim() }), undo: joinAgain });
    }, t('not_split'));
  return { otherNames: names.filter((other) => other !== name), separate, separating: split.isPending ? split.variables.name : undefined };
}

function useRemoveProduct({ id, name }: ProductDTO) {
  const { t } = useTranslation('products');
  const attempt = useAttempt();
  const remove = useDeleteProduct();
  const restore = useRestoreProduct();
  const navigation = useNavigation();
  const removeProduct = () =>
    attempt(async () => {
      await remove.mutateAsync(id);
      forgetProduct(id);
      // Unless the person has already gone back.
      if (navigation.isFocused()) leave();
      const message = { text: t('deleted', { name: name.trim() }), undo: () => restore.mutateAsync(id) };
      // The message belongs to the screen that slides in, whichever it is.
      setTimeout(() => showMessage(message), SLIDE_TIME);
    }, t('not_deleted'));
  return { removeProduct, isRemoving: remove.isPending };
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  shrink: { flexShrink: 1 },
  content: { gap: TITLED_SPACE },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  /** In the middle of the last line of the name. */
  pencil: { marginBottom: 9 },
  names: { marginTop: -8, marginBottom: -20 },
  // Two targets, one under the other. The words stay close to each other.
  name: { minHeight: 44, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  aisle: { minHeight: 44, flexDirection: 'row', alignItems: 'flex-start', paddingTop: 4, gap: 4 },
  wide: { marginHorizontal: -MARGIN },
  under: { marginTop: 16, borderTopWidth: 1 },
  words: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { flexShrink: 0, maxWidth: '60%' },
  other: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  split: { minHeight: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 6 },
  // Its sign ends where the pills do, not its box.
  arrow: { marginRight: -6 },
  options: { gap: 16 },
});
