import { Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/native/text';
import { AISLE, AisleIcon } from '@/components/ui/aisle-icon';
import { FoundName } from '@/components/ui/found';
import { MARGIN } from '@/constants/design';
import type { ProductOption } from '@/data/products';
import { useColors } from '@/hooks/use-styles';

type Props = { option: ProductOption; query: string; /** Another name, when that is why it was found. */ foundBy?: string; /** Nobody has bought it yet, so it offers to add the very name. */ isNew?: boolean; onPress: () => void };

/** One of the products that the written name can stand for. */
export function FoundProduct({ option, query, foundBy, isNew, onPress }: Props) {
  const { t } = useTranslation('common');
  const c = useColors();
  const name = option.name.trim();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: c.pressed }]}>
      {isNew ? <View style={s.add}><Plus size={24} color={c.accentIcon} strokeWidth={2.2} /></View> : <AisleIcon aisle={option.aisle} />}
      <View style={{ flex: 1 }}>
        <Text variant="headline">{isNew ? t('add_named', { name }) : <FoundName query={query}>{name}</FoundName>}</Text>
        {foundBy && <Text variant="footnote" color="onSurfaceMuted">{foundBy}</Text>}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { minHeight: 52, paddingVertical: 8, paddingHorizontal: MARGIN, flexDirection: 'row', alignItems: 'center', gap: 12 },
  add: { width: AISLE, alignItems: 'center' },
});
