import * as Notifications from 'expo-notifications';

type Scheduled = { id: string; name: string; endsAt: number; recipe: { id: number; name: string } };

const stopped = new Set<string>();

export async function scheduleTimer({ id, name, endsAt, recipe }: Scheduled) {
  try {
    const { granted } = await Notifications.requestPermissionsAsync();
    if (!granted || stopped.has(id) || endsAt <= Date.now()) return;
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: recipe.name.trim(), body: name, sound: true, data: { type: 'timer', recipe_id: recipe.id } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: endsAt, channelId: 'reminders' },
    });
  } catch (error) {
    console.error(error);
  }
}

export async function cancelTimer(id: string) {
  stopped.add(id);
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
    await Notifications.dismissNotificationAsync(id);
  } catch (error) {
    console.error(error);
  }
}
