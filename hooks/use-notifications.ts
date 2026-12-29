import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { useEffect, useEffectEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform } from 'react-native';
import { useSession } from '@/hooks/use-session';
import { useFindRecipeOfMeal } from '@/data/meals';
import { useToday } from '@/hooks/use-today';
import { backToTab, go } from '@/lib/navigation';
import { registerPhone, unregisterPhone } from '@/lib/notifications';
import { NOTIFICATIONS_OFF } from '@/lib/notifications-off';
import { closeSheets } from '@/lib/sheets';

const PERMISSION = ['notification-permission'];

Notifications.setNotificationHandler({
  handleNotification: async ({ request }) => {
    const type = request.content.data?.type;
    if (NOTIFICATIONS_OFF || type === 'timer') return { shouldShowBanner: false, shouldPlaySound: false, shouldShowList: false, shouldSetBadge: false };
    const isLoud = type !== 'list';
    return { shouldShowBanner: isLoud, shouldPlaySound: isLoud, shouldShowList: true, shouldSetBadge: false };
  },
});

export function useNotifications() {
  const { t } = useTranslation(['common', 'account']);
  const isLoggedIn = !!useSession().token;
  const isAllowed = !!useNotificationPermission().data?.granted;

  useQuery({
    queryKey: ['push-token'],
    queryFn: registerPhone,
    enabled: isLoggedIn && isAllowed && !NOTIFICATIONS_OFF,
    staleTime: Infinity,
    refetchOnMount: 'always',
  });
  useEffect(() => {
    if (!isLoggedIn) unregisterPhone().catch(() => {});
  }, [isLoggedIn]);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const { LOW, HIGH } = AndroidImportance;
    void Notifications.setNotificationChannelAsync('list', { name: t('tabs.list'), importance: LOW });
    void Notifications.setNotificationChannelAsync('reminders', { name: t('account:reminders'), importance: HIGH });
  }, [t]);
}

export const useNotificationPermission = () =>
  useQuery({ queryKey: PERMISSION, queryFn: () => Notifications.getPermissionsAsync(), networkMode: 'always' });

export function useAllowNotifications() {
  const client = useQueryClient();
  return async () => {
    const { canAskAgain } = await Notifications.getPermissionsAsync();
    if (!canAskAgain) return Linking.openSettings();
    client.setQueryData(PERMISSION, await Notifications.requestPermissionsAsync());
  };
}

export function useTouchedNotification() {
  const findRecipe = useFindRecipeOfMeal();
  const today = useToday();
  const touched = Notifications.useLastNotificationResponse();

  const open = useEffectEvent(async ({ type, meal_id, recipe_id }: Record<string, unknown>, notification: string) => {
    await closeSheets();
    if (type === 'timer') return go.timerOf(Number(recipe_id), notification);
    if (type === 'list') return backToTab('list');
    const id = await findRecipe(meal_id, today);
    if (id) go.recipe(id);
    else backToTab('menu');
  });
  useEffect(() => {
    if (!touched) return;
    Notifications.clearLastNotificationResponse();
    const { content, identifier } = touched.notification.request;
    void open(content.data ?? {}, identifier);
  }, [touched]);
}
