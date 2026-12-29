import { Bell, BookMarked, CalendarDays, Carrot, CookingPot, History, House, ListChecks, type LucideIcon, Package, Ruler, Scale, ShoppingBasket, Snowflake, Soup, Tag } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { Text } from '@/components/native/text';
import { useColors } from '@/hooks/use-styles';

const kinds = {
  list: ShoppingBasket,
  recipes: BookMarked,
  ingredients: Carrot,
  home: House,
  added: ListChecks,
  freezer: Snowflake,
  spices: Soup,
  steps: CookingPot,
  reminder: Bell,
  day: CalendarDays,
  recent: History,
  names: Tag,
  unit: Ruler,
  conversions: Scale,
  pack: Package,
} as const satisfies Record<string, LucideIcon>;
export type GroupKind = keyof typeof kinds;

type Props = {
  kind?: GroupKind | { sign: ReactNode };
  children: string;
  value?: string;
  isLarge?: boolean;
  isOverLines?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function GroupTitle({ kind, children, value, isLarge, isOverLines, style }: Props) {
  const c = useColors();
  const Icon = typeof kind === 'string' && kinds[kind];
  return (
    <View style={[s.row, { marginBottom: isOverLines ? 4 : isLarge ? 12 : 8 }, style]}>
      {Icon ? <Icon size={20} color={c.onSurfaceMuted} strokeWidth={2.2} /> : typeof kind === 'object' && kind.sign}
      <Text accessibilityRole="header" variant={isLarge ? 'title2' : 'headline'} color={isLarge ? 'onSurface' : 'onSurfaceMuted'} style={s.name}>{children}</Text>
      {!!value && <Text variant="subheadline" color="onSurfaceMuted">{value}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1 },
});
