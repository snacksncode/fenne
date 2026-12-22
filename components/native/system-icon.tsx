import { SymbolView, type SymbolViewProps, type SymbolWeight } from 'expo-symbols';
import { useWindowDimensions } from 'react-native';
import type { Colors } from '@/constants/colors';
import { useColors } from '@/hooks/use-styles';

type Name = Exclude<SymbolViewProps['name'], string>;

/** SF Symbols and what stands in for them on Android. A new symbol is added here. */
export const icons = {
  add: { ios: 'plus', android: 'add' },
  less: { ios: 'minus', android: 'remove' },
  check: { ios: 'checkmark', android: 'check' },
  checked: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  unchecked: { ios: 'circle', android: 'circle' },
  close: { ios: 'xmark', android: 'close' },
  clear: { ios: 'xmark.circle.fill', android: 'cancel' },
  chevron: { ios: 'chevron.forward', android: 'chevron_right' },
  more: { ios: 'ellipsis', android: 'more_horiz' },
  account: { ios: 'person.crop.circle', android: 'person' },
  offline: { ios: 'icloud.slash', android: 'cloud_off' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning' },
  edit: { ios: 'pencil', android: 'edit' },
  trash: { ios: 'trash', android: 'delete' },
  expand: { ios: 'chevron.down', android: 'keyboard_arrow_down' },
  back: { ios: 'chevron.left', android: 'chevron_left' },
  calendar: { ios: 'calendar', android: 'calendar_month' },
  swap: { ios: 'arrow.up.arrow.down', android: 'swap_vert' },
  time: { ios: 'clock', android: 'schedule' },
  history: { ios: 'clock.arrow.circlepath', android: 'history' },
  undo: { ios: 'arrow.uturn.backward', android: 'undo' },
  search: { ios: 'magnifyingglass', android: 'search' },
  freeze: { ios: 'snowflake', android: 'ac_unit' },
  unfreeze: { ios: 'sun.max', android: 'sunny' },
  product: { ios: 'shippingbox', android: 'inventory_2' },
  part: { ios: 'chart.pie', android: 'call_split' },
  gone: { ios: 'xmark.circle', android: 'cancel' },
  list: { ios: 'checklist', android: 'checklist' },
  home: { ios: 'house', android: 'home' },
  reminder: { ios: 'bell', android: 'notifications' },
  all: { ios: 'square.grid.2x2', android: 'grid_view' },
  recipe: { ios: 'book', android: 'menu_book' },
} satisfies Record<string, Name>;

export type IconName = keyof typeof icons;

type Props = {
  of: IconName | Name;
  size?: number;
  color?: keyof Colors;
  /** A color that is not one of the names, e.g. of an aisle. */
  tint?: string;
  weight?: SymbolWeight;
};

/** Only a picture, as large as the text around it. */
export function SystemIcon({ of, size = 20, color = 'label', tint, weight = 'regular' }: Props) {
  const colors = useColors();
  const { fontScale } = useWindowDimensions();
  const scaled = Math.round(size * Math.min(Math.max(fontScale, 1), 1.6));
  return (
    <SymbolView
      name={typeof of === 'string' ? icons[of] : of}
      size={scaled}
      weight={weight}
      tintColor={tint ?? colors[color]}
      style={{ width: scaled, height: scaled }}
    />
  );
}
