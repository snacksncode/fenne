import { BookMarked, House, type LucideIcon, ShoppingBasket, Utensils } from 'lucide-react-native';
import type { TabId } from '@/lib/tab-signals';

export const TAB_ICONS: Record<TabId, LucideIcon> = { menu: Utensils, list: ShoppingBasket, home: House, recipes: BookMarked };
