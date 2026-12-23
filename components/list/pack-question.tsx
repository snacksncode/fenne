import { useTranslation } from 'react-i18next';
import { PACK_SIZES } from '@/components/list/quantity';
import { shorten } from '@/components/list/shorten';
import { Question } from '@/components/native/question';
import { useAmounts } from '@/components/products/amounts';
import { useAnswerPackSize, useStopAskingForPack, type ListItemDTO } from '@/data/list';
import { nameOf } from '@/data/list-rows';
import { useSheets } from '@/lib/sheet-context';

/** Asked once something has been bought whose pack nobody knows. The next tick takes its place. */
export function PackQuestion({ row }: { row: ListItemDTO }) {
  const { t } = useTranslation(['common', 'list']);
  const { format } = useAmounts();
  const { present } = useSheets();
  const answer = useAnswerPackSize();
  const stopAsking = useStopAskingForPack();
  const { unit } = row.product;

  const askForOther = async () => {
    const other = await present('list-amount', {
      data: { title: t('list:pack'), units: unit === 'ml' ? ['ml', 'l'] : ['g', 'kg'] },
    });
    if (other) answer(row.id, other.unit === unit ? other.amount : other.amount * 1000);
  };

  return (
    <Question
      answers={[
        ...PACK_SIZES[unit].map((size) => ({ label: format(size, unit), onPress: () => answer(row.id, size) })),
        { label: t('list:other'), onPress: () => void askForOther() },
      ]}
      refusal={{ label: t('list:do_not_ask'), onPress: () => stopAsking(row.id) }}
    >
      {t('list:pack_question', { name: shorten(nameOf(row)) })}
    </Question>
  );
}
