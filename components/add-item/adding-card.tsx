import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import type { Added } from '@/components/add-item/adding';
import { Already, useAlready } from '@/components/add-item/already';
import type { Where } from '@/components/add-item/amounts';
import { AisleStrip } from '@/components/add-item/aisle-strip';
import { PlaceSwitch } from '@/components/add-item/place-switch';
import { Text } from '@/components/native/text';
import { mostOf } from '@/components/products/amount-limits';
import { AisleIcon } from '@/components/ui/aisle-icon';
import { GlassTouch } from '@/components/native/glass-touch';
import { AmountStepper } from '@/components/products/amount-stepper';
import { CARD_RADIUS } from '@/constants/design';
import type { ProductOption } from '@/data/products';
import { useCard, useColors } from '@/hooks/use-styles';
import { type Amount, PACK } from '@/lib/amount';

type Props = {
  option: ProductOption;
  amount: Amount;
  where: Where;
  added?: Added;
  isFrozen: boolean;
  /** Nobody has bought such a thing yet and the catalogue does not know it. */
  isNew: boolean;
  /** Just added, for a moment. */
  isDone: boolean;
  onAmount: (amount: Amount) => void;
  onPlace: (isFrozen: boolean) => void;
  onAisle: (aisle: string) => void;
  onAdd: () => void;
};

/** What is being written now, with its amount and the main button. */
export function AddingCard({ option, amount, where, added, isFrozen, isNew, isDone, onAmount, onPlace, onAisle, onAdd }: Props) {
  const { t } = useTranslation('list');
  const c = useColors();
  const card = useCard();
  const facts = useAlready(where)(option, added);
  const canAdd = !isDone && amount.count > 0;
  const color = canAdd ? c.onPrimary : isDone ? c.onSurface : c.onPrimaryOff;
  const name = option.name.trim();
  // Packages of an unknown size are not counted at home: there is some of it.
  const most = where === 'home' && amount.unit === PACK && !amount.pack ? 1 : mostOf(amount);
  return (
    <View style={[s.card, card]}>
      <View style={s.name}>
        <AisleIcon aisle={option.aisle} />
        <View style={s.names}>
          <Text variant="title2" numberOfLines={2}>{name}</Text>
          {isNew && <Text variant="subheadline" color="onSurfaceMuted">{t('adding.new')}</Text>}
          <Already facts={facts} />
        </View>
      </View>
      {isNew && <AisleStrip chosen={option.aisle} onChoose={onAisle} />}
      {where === 'home' && <PlaceSwitch isFrozen={isFrozen} onChange={onPlace} />}
      <View style={s.actions}>
        <View style={{ flexGrow: 1 }}><AmountStepper key={name} isDraft label={`${name}, ${t('adding.amount')}`} amount={amount} most={most} onChange={onAmount} /></View>
        <GlassTouch disabled={!canAdd} accessibilityState={{ disabled: !canAdd }} onPress={onAdd} tint={canAdd ? c.primary : undefined} isStrong={canAdd} style={s.add}>
          {/* A plus here would stand next to the one of the amount. */}
          {isDone && <Check size={20} color={color} strokeWidth={2.4} />}
          <Text variant="headline" numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ color }}>{t(isDone ? 'adding.done' : added ? 'save' : 'adding.add')}</Text>
        </GlassTouch>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: CARD_RADIUS, borderCurve: 'continuous', borderWidth: 1, padding: 16, gap: 16 },
  name: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 12 },
  names: { flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  add: { minHeight: 48, borderRadius: 24, minWidth: 108, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
});
