import { SymbolView, type SymbolViewProps, type SymbolWeight } from 'expo-symbols';
import {
  ArrowUpDown,
  Bell,
  BookMarked,
  CalendarDays,
  ChartPie,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleCheck,
  CircleSlash,
  CircleX,
  Clock,
  CloudOff,
  Ellipsis,
  History,
  House,
  LayoutGrid,
  Menu,
  Minus,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingBasket,
  Snowflake,
  Sun,
  Trash2,
  TriangleAlert,
  Undo2,
  UserRound,
  X,
} from 'lucide-react-native';
import { useWindowDimensions } from 'react-native';
import type { Colors } from '@/constants/colors';
import { useColors } from '@/hooks/use-styles';

type Name = Exclude<SymbolViewProps['name'], string>;

/**
 * The icons of Fenne: `drawn` in the content, `image` (the same drawing, 22 points) in the system's bars, and the
 * system's symbols for its menus. A new one is added here.
 */
export const icons = {
  add: { drawn: Plus, image: require('@/assets/icons/add.png'), ios: 'plus', android: 'add' },
  less: { drawn: Minus, image: require('@/assets/icons/less.png'), ios: 'minus', android: 'remove' },
  check: { drawn: Check, image: require('@/assets/icons/check.png'), ios: 'checkmark', android: 'check' },
  checked: {
    drawn: CircleCheck,
    image: require('@/assets/icons/checked.png'),
    ios: 'checkmark.circle.fill',
    android: 'check_circle',
  },
  unchecked: { drawn: Circle, image: require('@/assets/icons/unchecked.png'), ios: 'circle', android: 'circle' },
  close: { drawn: X, image: require('@/assets/icons/close.png'), ios: 'xmark', android: 'close' },
  clear: { drawn: CircleX, image: require('@/assets/icons/clear.png'), ios: 'xmark.circle.fill', android: 'cancel' },
  chevron: {
    drawn: ChevronRight,
    image: require('@/assets/icons/chevron.png'),
    ios: 'chevron.forward',
    android: 'chevron_right',
  },
  more: { drawn: Ellipsis, image: require('@/assets/icons/more.png'), ios: 'ellipsis', android: 'more_horiz' },
  account: {
    drawn: UserRound,
    image: require('@/assets/icons/account.png'),
    ios: 'person.crop.circle',
    android: 'person',
  },
  offline: { drawn: CloudOff, image: require('@/assets/icons/offline.png'), ios: 'icloud.slash', android: 'cloud_off' },
  warning: {
    drawn: TriangleAlert,
    image: require('@/assets/icons/warning.png'),
    ios: 'exclamationmark.triangle',
    android: 'warning',
  },
  edit: { drawn: Pencil, image: require('@/assets/icons/edit.png'), ios: 'pencil', android: 'edit' },
  trash: { drawn: Trash2, image: require('@/assets/icons/trash.png'), ios: 'trash', android: 'delete' },
  expand: {
    drawn: ChevronDown,
    image: require('@/assets/icons/expand.png'),
    ios: 'chevron.down',
    android: 'keyboard_arrow_down',
  },
  back: { drawn: ChevronLeft, image: require('@/assets/icons/back.png'), ios: 'chevron.left', android: 'chevron_left' },
  calendar: {
    drawn: CalendarDays,
    image: require('@/assets/icons/calendar.png'),
    ios: 'calendar',
    android: 'calendar_month',
  },
  swap: {
    drawn: ArrowUpDown,
    image: require('@/assets/icons/swap.png'),
    ios: 'arrow.up.arrow.down',
    android: 'swap_vert',
  },
  time: { drawn: Clock, image: require('@/assets/icons/time.png'), ios: 'clock', android: 'schedule' },
  history: {
    drawn: History,
    image: require('@/assets/icons/history.png'),
    ios: 'clock.arrow.circlepath',
    android: 'history',
  },
  undo: { drawn: Undo2, image: require('@/assets/icons/undo.png'), ios: 'arrow.uturn.backward', android: 'undo' },
  search: { drawn: Search, image: require('@/assets/icons/search.png'), ios: 'magnifyingglass', android: 'search' },
  freeze: { drawn: Snowflake, image: require('@/assets/icons/freeze.png'), ios: 'snowflake', android: 'ac_unit' },
  unfreeze: { drawn: Sun, image: require('@/assets/icons/unfreeze.png'), ios: 'sun.max', android: 'sunny' },
  product: { drawn: Package, image: require('@/assets/icons/product.png'), ios: 'shippingbox', android: 'inventory_2' },
  part: { drawn: ChartPie, image: require('@/assets/icons/part.png'), ios: 'chart.pie', android: 'call_split' },
  gone: { drawn: CircleSlash, image: require('@/assets/icons/gone.png'), ios: 'xmark.circle', android: 'cancel' },
  list: { drawn: ShoppingBasket, image: require('@/assets/icons/list.png'), ios: 'checklist', android: 'checklist' },
  home: { drawn: House, image: require('@/assets/icons/home.png'), ios: 'house', android: 'home' },
  reminder: { drawn: Bell, image: require('@/assets/icons/reminder.png'), ios: 'bell', android: 'notifications' },
  all: { drawn: LayoutGrid, image: require('@/assets/icons/all.png'), ios: 'square.grid.2x2', android: 'grid_view' },
  recipe: { drawn: BookMarked, image: require('@/assets/icons/recipe.png'), ios: 'book', android: 'menu_book' },
  drag: { drawn: Menu, image: require('@/assets/icons/drag.png'), ios: 'line.3.horizontal', android: 'drag_handle' },
} as const;

export type IconName = keyof typeof icons;

type Props = {
  of: IconName | Name;
  size?: number;
  color?: keyof Colors;
  /** A color that is not one of the names, e.g. of an aisle. */
  tint?: string;
  weight?: SymbolWeight;
  strokeWidth?: number;
  /** In a circle, which does not grow with the text. */
  isFixed?: boolean;
};

/** Only a picture, as large as the text around it. */
export function SystemIcon({ of, size = 20, color = 'label', tint, weight = 'regular', strokeWidth = 2, isFixed }: Props) {
  const colors = useColors();
  const { fontScale } = useWindowDimensions();
  const scaled = isFixed ? size : Math.round(size * Math.min(Math.max(fontScale, 1), 1.6));
  const tintColor = tint ?? colors[color];
  if (typeof of === 'string') {
    const Drawn = icons[of].drawn;
    return <Drawn size={scaled} color={tintColor} strokeWidth={strokeWidth} />;
  }
  return (
    <SymbolView
      name={of}
      size={scaled}
      weight={weight}
      tintColor={tintColor}
      style={{ width: scaled, height: scaled }}
    />
  );
}
