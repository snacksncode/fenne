import { Check, Plus, Snowflake } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Added } from '@/components/add-item/adding';
import { Already, type Fact } from '@/components/add-item/already';
import { Glass } from '@/components/native/glass';
import { MovingView, Still } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { useAmountWords } from '@/components/products/amounts';
import { AISLE, AisleIcon } from '@/components/ui/aisle-icon';
import { FoundName } from '@/components/ui/found';
import { MARGIN } from '@/constants/design';
import { appear } from '@/constants/motion';
import type { ProductOption } from '@/data/products';
import { useColors } from '@/hooks/use-styles';
import type { Amount } from '@/lib/amount';

type Props = {
  option: ProductOption;
  isNew: boolean;
  query: string;
  foundBy?: string;
  amount: Amount;
  facts: Fact[];
  added?: Added;
  hasLine: boolean;
  onPick: () => void;
  onPlus: () => void;
};

export function OptionRow({ option, isNew, query, foundBy, amount, facts, added, hasLine, onPick, onPlus }: Props) {
  const { t } = useTranslation(['list', 'common']);
  const c = useColors();
  const { write } = useAmountWords();
  const [isPressed, setIsPressed] = useState(false);
  const Mark = added?.isFrozen ? Snowflake : Check;
  const name = option.name.trim();
  const title = isNew ? t('common:add_named', { name }) : name;
  return (
    <View style={[s.row, isPressed && { backgroundColor: c.card }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[title, foundBy, write(amount), ...facts.map(({ spoken }) => spoken)].filter(Boolean).join(', ')}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        onPress={onPick}
        style={s.pick}
      >
        <View style={s.said}>
          <AisleIcon aisle={option.aisle} />
          <View style={s.names}>
            <Text variant="headline" numberOfLines={2}>{isNew ? title : <FoundName query={query}>{name}</FoundName>}</Text>
            {foundBy && <Text variant="subheadline" color="onSurfaceMuted" numberOfLines={1}><FoundName query={query}>{foundBy}</FoundName></Text>}
          </View>
          {added ? <Text variant="subheadline" color="onSurfaceMuted" numberOfLines={1} maxFontSizeMultiplier={1.6}>{write(amount)}</Text> : <Already facts={facts.slice(0, 1)} />}
        </View>
      </Pressable>
      <Touch accessibilityLabel={added ? t('adding.undo_named', { name }) : `${t('adding.add_named', { name })}, ${write(amount)}`} onPress={onPlus} containerStyle={s.plus}>
        <Glass isAlive tint={c.control} edge={c.cardOutline} style={s.sign}>
          <Still>
            <MovingView key={added ? 'done' : 'add'} entering={appear}>{added ? <Mark size={18} color={added.isFrozen ? c.frozenIcon : c.goodIcon} strokeWidth={2.8} /> : <Plus size={18} color={c.onSurface} strokeWidth={2.4} />}</MovingView>
          </Still>
        </Glass>
      </Touch>
      {hasLine && <View style={[s.line, { backgroundColor: c.divider }]} />}
    </View>
  );
}

const s = StyleSheet.create({
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center' },
  pick: { flex: 1, alignSelf: 'stretch', justifyContent: 'center', paddingLeft: MARGIN, paddingVertical: 8 },
  said: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  names: { flex: 1 },
  plus: { minHeight: 52, justifyContent: 'center', marginLeft: 8, paddingLeft: 4, paddingRight: MARGIN },
  sign: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', left: MARGIN + AISLE + 12, right: MARGIN, bottom: 0, height: 1 },
});
