import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { PACK_SIZES } from '@/components/list/quantity';
import { shorten } from '@/components/list/shorten';
import { Question } from '@/components/ui/question';
import { useAmounts } from '@/components/products/amounts';
import { mostOf, startOf } from '@/components/products/amount-limits';
import { BigButton } from '@/components/ui/options';
import { SheetTitle } from '@/components/ui/sheet-title';
import { BottomSheet } from '@/components/ui/sheet';
import { AmountStepper } from '@/components/products/amount-stepper';
import { useAnswerPackSize, useStopAskingForPack, type ListItemDTO } from '@/data/list';
import { nameOf } from '@/data/list-rows';
import { inBase } from '@/lib/amount';

/** Asked once something has been bought whose pack nobody knows. The next tick takes its place. */
export function PackQuestion({ row, onClose }: { row: ListItemDTO; onClose: () => void }) {
  const { t } = useTranslation('list');
  const { format } = useAmounts();
  const answer = useAnswerPackSize();
  const stopAsking = useStopAskingForPack();
  const [isOther, setIsOther] = useState(false);
  const { unit } = row.product;
  const save = (size: number) => {
    setIsOther(false);
    answer(row.id, size);
  };
  return (
    <>
      <Question
        answers={[
          ...PACK_SIZES[unit].map((size) => ({ label: format(size, unit), onPress: () => save(size) })),
          { label: t('other'), onPress: () => setIsOther(true) },
        ]}
        onClose={onClose}
        refusal={{ label: t('do_not_ask'), onPress: () => stopAsking(row.id) }}
      >
        {t('pack_question', { name: shorten(nameOf(row)) })}
      </Question>
      <BottomSheet isOpen={isOther} onClose={() => setIsOther(false)} header={<SheetTitle>{t('pack')}</SheetTitle>}>
        <OtherSize unit={unit} onSave={save} />
      </BottomSheet>
    </>
  );
}

function OtherSize({ unit, onSave }: { unit: ListItemDTO['product']['unit']; onSave: (size: number) => void }) {
  const { t } = useTranslation('list');
  const [size, setSize] = useState(() => startOf({ unit, pack_size: null }));
  return (
    <View style={s.other}>
      <AmountStepper size="large" label={t('pack')} amount={size} most={mostOf(size)} onChange={setSize} />
      <BigButton text={t('save')} isOff={size.count <= 0} onPress={() => onSave(inBase(size).count)} />
    </View>
  );
}

const s = StyleSheet.create({ other: { gap: 16, paddingHorizontal: 20 } });
