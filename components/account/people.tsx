import { useTranslation } from 'react-i18next';
import { Share, View } from 'react-native';
import { partition } from 'remeda';
import { formatJoinCode } from '@/components/account/codes';
import { Text } from '@/components/native/text';
import { Avatar, rowStyle } from '@/components/ui/rows';
import { useFamily, useMe } from '@/data/account';
import { openSheet } from '@/lib/sheets';

export type Person = { id: number; name: string; isMe: boolean; isHost: boolean; /** Among the others. It gives the color. */ place: number };

/** Everybody in the household, me first. Nothing until it is known. */
export function usePeople(): Person[] | undefined {
  const { data: household } = useFamily();
  const { data: me } = useMe();
  if (!household) return;
  const [mine, others] = partition(household.members, ({ id }) => id === me?.id);
  return [...mine, ...others].map(({ id, name }) => ({ id, name, isMe: id === me?.id, isHost: id === household.host_id, place: Math.max(others.findIndex((one) => one.id === id), 0) }));
}

/** In a card, next to rows. */
export function PersonRow({ name, isMe, place }: Person) {
  const { t } = useTranslation('account');
  return (
    <View accessible style={rowStyle}>
      <Avatar name={name} isMe={isMe} place={place} />
      <Text variant="headline" numberOfLines={2} style={{ flex: 1 }}>{name}</Text>
      {isMe && <Text variant="subheadline" color="onSurfaceMuted">{t('you')}</Text>}
    </View>
  );
}

/** Sends the code. Nothing until the household is known. */
export function useInvite() {
  const { t } = useTranslation('account');
  const { data: household } = useFamily();
  const { data: me } = useMe();
  if (!household) return;
  return async () => {
    // Until now nobody else could see the name.
    if (me?.name === t('default_name')) await openSheet('name-to-invite');
    await Share.share({ message: t('invitation', { code: formatJoinCode(household.join_code) }) });
  };
}
