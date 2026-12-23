import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, View } from 'react-native';
import { capitalize, groupBy } from 'remeda';
import { useStockWords } from '@/components/home/use-stock-words';
import { Page } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { Placed, SectionHeader } from '@/components/native/section';
import { SkeletonRows } from '@/components/native/skeleton';
import { Empty, Pending } from '@/components/native/states';
import { SystemIcon } from '@/components/native/system-icon';
import { useAmounts } from '@/components/products/amounts';
import { useProductId } from '@/components/products/product-page';
import { useAttempt } from '@/components/products/use-changes';
import { useMovements, useUndoMovement, type MovementDTO } from '@/data/home';
import { toDay } from '@/date-tools';
import { useDelayed } from '@/hooks/use-delayed';

/** Every change of the stock, the newest first. Each can be undone. */
export default function HistoryScreen() {
  const { t } = useTranslation(['home', 'products']);
  const query = useMovements(useProductId());
  const { relative } = useStockWords();
  const isWaiting = useDelayed(!query.data) || !query.data;
  const attempt = useAttempt();
  const { mutateAsync: undo } = useUndoMovement();
  /** Gone from the screen at once, and back when the server refuses. */
  const [undone, setUndone] = useState<number[]>([]);
  const undoEntry = (id: number) => {
    if (undone.includes(id)) return;
    setUndone((ids) => [...ids, id]);
    void attempt(
      () =>
        undo({ id, undone: true }).catch((error) => {
          setUndone((ids) => ids.filter((other) => other !== id));
          throw error;
        }),
      t('products:not_undone')
    );
  };
  const entries = isWaiting ? [] : query.data!.filter(({ id }) => !undone.includes(id));
  const days = Object.entries(groupBy(entries, ({ occurred_at }) => toDay(occurred_at)));
  return (
    <Page title={t('history')}>
      {(scroll) => (
        <SectionList
          {...scroll}
          sections={days.map(([day, data]) => ({ day, data }))}
          keyExtractor={({ id }) => String(id)}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => <SectionHeader title={capitalize(relative(section.day))} />}
          renderItem={({ item, index, section }) => (
            <Placed isFirst={index === 0} isLast={index === section.data.length - 1}>
              <Entry movement={item} onUndo={() => undoEntry(item.id)} />
            </Placed>
          )}
          ListEmptyComponent={
            isWaiting ? (
              <Pending query={query} what={t('products:history_not_loaded')} skeleton={<HistorySkeleton />} />
            ) : (
              <Empty symbol="history" text={t('no_history')} />
            )
          }
        />
      )}
    </Page>
  );
}

/** One day of it. */
const HistorySkeleton = () => (
  <>
    <View aria-hidden>
      <SectionHeader title=" " />
    </View>
    <SkeletonRows start="check" hasValue />
  </>
);

const ICONS = {
  purchase: 'list', added: 'home', set: 'edit', have: 'check', move: 'freeze', cook: 'recipe', expire: 'time',
} as const;

function Entry({ movement, onUndo }: { movement: MovementDTO; onUndo: () => void }) {
  const { t } = useTranslation(['common', 'home']);
  const { format, formatWhole } = useAmounts();
  const { kind, amount, unit, frozen, label, meal } = movement;

  const isGone = kind === 'set' && amount === 0;
  const name =
    meal?.name.trim() ??
    (kind === 'move' ? t(frozen ? 'home:kinds.freeze' : 'home:kinds.unfreeze')
    : isGone ? t('home:kinds.gone')
    : kind === 'set' && frozen ? t('home:kinds.set_frozen')
    : t(`home:kinds.${kind}`));
  const sign = kind === 'cook' ? '−' : kind === 'purchase' || kind === 'added' ? '+' : '';
  // A meal with a measure that cannot be converted keeps the recipe's words. The server says them as "0.5 pęczek".
  const [, number, measure = null] = label?.match(/^([\d.]+)(?: (.+))?$/) ?? [];
  const words = number ? format(Number(number), measure) : label;
  const change = amount === null ? (kind === 'cook' && words) || '' : isGone ? '' : sign + formatWhole(amount, unit);
  return (
    <Row
      name={name}
      value={change}
      leading={<SystemIcon of={isGone ? 'gone' : kind === 'move' && !frozen ? 'unfreeze' : ICONS[kind]} color="labelFaint" />}
      actions={[
        {
          label: t('undo'),
          symbol: 'undo',
          isInSwipe: true,
          onPress: onUndo,
        },
      ]}
    />
  );
}
