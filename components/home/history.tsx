import { useRouter } from 'expo-router';
import { Undo2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useStockWords } from '@/components/home/use-stock-words';
import { useAmounts } from '@/components/products/amounts';
import { Section } from '@/components/products/section';
import { useAttempt } from '@/components/products/use-changes';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Pending } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useMovements, useUndoMovement, type MovementDTO } from '@/data/home';
import { toDay } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { showMessage } from '@/lib/message';

const RECENT = 5;

/** Every change of the stock, the newest first. Each can be undone. */
export function History({ productId }: { productId: number }) {
  const { t } = useTranslation('home');
  const query = useMovements(productId);
  const [isWhole, setIsWhole] = useState(false);
  const attempt = useAttempt();
  const undo = useUndoMovement();
  const { data: movements } = query;

  const undoEntry = ({ id }: MovementDTO, entry: string) =>
    attempt(async () => {
      await undo.mutateAsync({ id, undone: true });
      showMessage({ text: t('undone', { entry }), undo: () => undo.mutateAsync({ id, undone: false }) });
    });
  return (
    <Section title={t('history')}>
      {!movements && <Pending query={query} />}
      {movements?.length === 0 && <Text color="textMuted">{t('no_history')}</Text>}
      {movements?.slice(0, isWhole ? undefined : RECENT).map((movement) => (
        <Entry key={movement.id} movement={movement} onUndo={(name) => undoEntry(movement, name)} />
      ))}
      {!isWhole && movements && movements.length > RECENT && (
        <Button variant="link" title={t('whole_history')} onPress={() => setIsWhole(true)} style={styles.more} />
      )}
    </Section>
  );
}

function Entry({ movement, onUndo }: { movement: MovementDTO; onUndo: (name: string) => void }) {
  const { t } = useTranslation('home');
  const styles = useStyles();
  const router = useRouter();
  const { formatWhole } = useAmounts();
  const { relative } = useStockWords();
  const { kind, amount, unit, frozen, label, meal, user, occurred_at } = movement;

  const isGone = kind === 'set' && amount === 0;
  const name =
    meal?.name ??
    (kind === 'move' ? t(frozen ? 'kinds.freeze' : 'kinds.unfreeze')
    : isGone ? t('kinds.gone')
    : kind === 'set' && frozen ? t('kinds.set_frozen')
    : t(`kinds.${kind}`));
  const sign = kind === 'cook' ? '−' : kind === 'purchase' || kind === 'added' ? '+' : '';
  // A meal with a measure that cannot be converted keeps the recipe's words.
  const change = amount === null ? (kind === 'cook' && label) || '' : isGone ? '' : sign + formatWhole(amount, unit);
  const detail = [relative(toDay(occurred_at)), user?.name, kind !== 'cook' && label].filter(Boolean).join(', ');
  const recipe = meal?.recipe_id;
  return (
    <View style={styles.entry}>
      <View style={styles.texts}>
        <Text
          variant="strong"
          accessibilityRole={recipe ? 'link' : undefined}
          onPress={recipe ? () => router.push({ pathname: '/recipe/[id]', params: { id: recipe } }) : undefined}
        >
          {name}
        </Text>
        <Text variant="detail" color="textMuted">
          {detail}
        </Text>
      </View>
      <Text variant="strong" style={styles.change}>
        {change}
      </Text>
      <IconButton variant="plain" icon={Undo2} label={t('undo_entry', { entry: name })} onPress={() => onUndo(name)} />
    </View>
  );
}

const styles = StyleSheet.create({ more: { alignSelf: 'flex-start' } });

const useStyles = createStyles((colors) => ({
  entry: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: colors.line,
  },
  texts: { flex: 1 },
  change: { flexShrink: 1, textAlign: 'right' },
}));
