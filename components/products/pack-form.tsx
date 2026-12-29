import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { ErrorLine } from '@/components/native/error-line';
import { mostOf } from '@/components/products/amount-limits';
import { AmountStepper } from '@/components/products/amount-stepper';
import { useAmountWords } from '@/components/products/amounts';
import { BigButton, OptionRows } from '@/components/ui/options';
import { Chips } from '@/components/ui/rows';
import { BUTTON_GAP, MARGIN } from '@/constants/design';
import type { BaseUnit } from '@/data/products';
import { useBackButton } from '@/hooks/use-back-button';
import { useLargeText } from '@/hooks/use-large-text';
import type { Amount } from '@/lib/amount';

export type PackSize = { count: number; unit: BaseUnit };

const units: BaseUnit[] = ['g', 'ml', 'szt.'];
const usual: Record<BaseUnit, number> = { g: 250, ml: 500, 'szt.': 10 };

type Props = {
  size?: PackSize;
  /** What it is counted in, when nobody has said the package. */
  unit: BaseUnit;
  error?: string | null;
  isSaving?: boolean;
  onSave: (size: PackSize) => void;
  onRemove?: () => void;
  onCancel?: () => void;
};
/** How big one package is. The unit is a part of it, because the size means nothing alone. */
export function PackForm({ size: first, unit, error, isSaving, onSave, onRemove, onCancel }: Props) {
  const { t } = useTranslation('products');
  const { parts } = useAmountWords();
  const isLarge = useLargeText();
  useBackButton(!!onCancel, () => onCancel?.());
  const [size, setSize] = useState<Amount & PackSize>(first ?? { count: usual[unit], unit });
  return (
    <View style={s.form}>
      <View style={s.padded}>
        <AmountStepper key={size.unit} size="large" label={t('pack')} amount={size} most={mostOf(size)} onChange={({ count }) => setSize({ ...size, count })} />
        {!!error && <ErrorLine isLarge>{error}</ErrorLine>}
      </View>
      <Chips
        options={units}
        chosen={size.unit}
        nameOf={(one) => parts({ count: 5, unit: one }).unit}
        onChoose={(one) => one !== size.unit && setSize({ count: one === first?.unit ? first.count : usual[one], unit: one })}
      />
      <View style={s.padded}>
        {onRemove && <OptionRows options={[{ name: t('pack_remove'), Icon: Trash2, isDestructive: true, onPress: onRemove }]} />}
        <View style={!isLarge && s.buttons}>
          {onCancel && <BigButton isQuiet text={t('cancel')} onPress={onCancel} style={!isLarge && s.fill} />}
          <BigButton text={t('save')} isOff={size.count <= 0} isBusy={isSaving} onPress={() => onSave(size)} style={!isLarge && s.fill} />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  form: { gap: 16 },
  padded: { paddingHorizontal: MARGIN, gap: 16 },
  buttons: { flexDirection: 'row', gap: BUTTON_GAP },
});
