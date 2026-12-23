import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform } from 'react-native';
import { useSession } from '@/contexts/session';
import { mealsAheadQuery } from '@/data/meals';
import { useToday } from '@/hooks/use-today';
import { registerPhone, unregisterPhone } from '@/lib/notifications';
import { useSheets } from '@/lib/sheet-context';

const PERMISSION = ['notification-permission'];

// While the app is open. News about the List is quiet, as it is outside the app.
Notifications.setNotificationHandler({
  handleNotification: async ({ request }) => {
    const isLoud = request.content.data?.type !== 'list';
    return { shouldShowBanner: isLoud, shouldPlaySound: isLoud, shouldShowList: true, shouldSetBadge: false };
  },
});

/** Keeps the phone registered for as long as somebody is logged in and allows it. For the root layout. */
export function useNotifications() {
  const { t } = useTranslation(['common', 'account']);
  const isLoggedIn = !!useSession().token;
  const isAllowed = !!useNotificationPermission().data?.granted;

  useQuery({
    queryKey: ['push-token'],
    queryFn: registerPhone,
    enabled: isLoggedIn && isAllowed,
    staleTime: Infinity,
    refetchOnMount: 'always',
  });
  useEffect(() => {
    if (!isLoggedIn) unregisterPhone().catch(() => {});
  }, [isLoggedIn]);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    // The server sends to these channels. Doing it again only changes their names.
    const { LOW, HIGH } = AndroidImportance;
    void Notifications.setNotificationChannelAsync('list', { name: t('tabs.list'), importance: LOW });
    void Notifications.setNotificationChannelAsync('reminders', { name: t('account:reminders'), importance: HIGH });
  }, [t]);
}

/** Asked for again whenever the app comes back, because it can be changed in the phone's settings. */
export const useNotificationPermission = () =>
  useQuery({ queryKey: PERMISSION, queryFn: () => Notifications.getPermissionsAsync(), networkMode: 'always' });

/** The system asks only once. Later the phone's settings are the only way. */
export function useAllowNotifications() {
  const client = useQueryClient();
  return async () => {
    const { canAskAgain } = await Notifications.getPermissionsAsync();
    if (!canAskAgain) return Linking.openSettings();
    client.setQueryData(PERMISSION, await Notifications.requestPermissionsAsync());
  };
}

/** Opens the List, the recipe or the cooking that a touched notification is about. For the layout of all screens. */
export function useTouchedNotification() {
  const router = useRouter();
  const client = useQueryClient();
  const today = useToday();
  const { dismissAll } = useSheets();
  const touched = Notifications.useLastNotificationResponse();

  const open = useEffectEvent(async ({ type, meal_id, recipe_id }: Record<string, unknown>) => {
    await dismissAll();
    if (type === 'timer') return router.navigate({ pathname: '/cook/[id]', params: { id: String(recipe_id) } });
    if (type === 'list') return router.dismissTo('/groceries');
    // The meal may have been moved, changed or deleted since then.
    const meals = await client.fetchQuery(mealsAheadQuery(today)).catch(() => []);
    const id = meals.find((meal) => meal.id === meal_id)?.recipe_id;
    if (id) router.push({ pathname: '/recipe/[id]', params: { id } });
    else router.dismissTo('/');
  });
  useEffect(() => {
    if (!touched) return;
    Notifications.clearLastNotificationResponse();
    void open(touched.notification.request.content.data ?? {});
  }, [touched]);
}
