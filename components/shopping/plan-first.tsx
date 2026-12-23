import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo } from 'react-native';
import { Question } from '@/components/native/question';
import { useHome } from '@/data/home';
import { mealsAheadQuery } from '@/data/meals';
import { useProducts } from '@/data/products';
import { useToday } from '@/hooks/use-today';

/**
 * Surely no meals and nothing that could want a look in the kitchen, so the shopping from the Menu would be empty. While
 * something is not known yet, it is not sure.
 */
export function useIsNothingPlanned() {
  const today = useToday();
  const { data: meals } = useQuery(mealsAheadQuery(today));
  const { data: products } = useProducts();
  const { data: home } = useHome();
  if (!meals || !products || !home || meals.length) return false;

  // "Przypomnij przy zakupach" also works without meals, once its time has passed.
  return products.every(({ id, remind, always_have }) => {
    if (!remind || always_have) return true;
    const item = home.find(({ product }) => product.id === id);
    return !!item?.since && item.fresh !== 0 && !(item.expires_on && item.expires_on <= today);
  });
}

/** Said on the List instead of opening an empty shopping. As short-lived as other messages. */
export function PlanFirst({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation(['shopping', 'common']);
  const router = useRouter();
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const timer = setTimeout(async () => {
      // A screen reader needs more time to get to the button.
      if (!(await AccessibilityInfo.isScreenReaderEnabled())) close();
    }, VISIBLE_FOR);
    return () => clearTimeout(timer);
  }, []);
  const openMenu = () => {
    onClose();
    router.navigate('/');
  };
  return <Question answers={[{ label: t('common:tabs.menu'), onPress: openMenu }]}>{t('nothing_planned')}</Question>;
}

const VISIBLE_FOR = 5000;
