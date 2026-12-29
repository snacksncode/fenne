import { ChevronDown, Crown, UserMinus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { confirm } from '@/components/account/confirm';
import { type Person, usePeople } from '@/components/account/people';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { Dropdown } from '@/components/ui/dropdown';
import { Avatar } from '@/components/ui/rows';
import { type HouseholdDTO, useRemoveMember } from '@/data/account';
import { useAttempt } from '@/hooks/use-attempt';
import { useColors } from '@/hooks/use-styles';

/** Everybody in the household. Only the host can touch the others, to remove them. */
export function Members({ household }: { household: HouseholdDTO }) {
  const { t } = useTranslation('account');
  const people = usePeople();
  const remove = useRemoveMember();
  const attempt = useAttempt();
  const isMine = people?.some(({ isMe, isHost }) => isMe && isHost);

  const askToRemove = ({ id, name }: Person) =>
    confirm(t, {
      title: t('remove_question'),
      text: t('remove_long', { name }),
      action: t('remove'),
      onConfirm: () => void attempt(() => remove.mutateAsync(id), t('not_removed')),
    });

  return (
    <View style={s.people}>
      {people?.map((person) => {
        if (!isMine || person.isMe) return <Member key={person.id} person={person} hasOthers={household.members.length > 1} />;
        return (
          <Dropdown key={person.id} options={[{ name: t('remove_member'), Icon: UserMinus, isDestructive: true, onPress: () => askToRemove(person) }]}>
            {(open) => (
              <Touch accessibilityLabel={t('options_of', { name: person.name })} disabled={remove.isPending} onPress={open}>
                <Member person={person} canOpen />
              </Touch>
            )}
          </Dropdown>
        );
      })}
    </View>
  );
}

function Member({ person: { name, isMe, isHost, place }, hasOthers, canOpen }: { person: Person; hasOthers?: boolean; canOpen?: boolean }) {
  const { t } = useTranslation('account');
  const c = useColors();
  return (
    <View accessible={!canOpen} accessibilityLabel={isHost && hasOthers ? [t('host', { name }), isMe && t('you')].filter(Boolean).join(', ') : undefined} style={s.person}>
      <Avatar name={name} isMe={isMe} place={place} size={44} />
      <Text variant="headline" numberOfLines={2} style={{ flexShrink: 1 }}>{name}</Text>
      {isHost && hasOthers && <Crown size={17} color={c.accent} strokeWidth={2.2} style={s.beside} />}
      {isMe && <Text variant="subheadline" color="onSurfaceMuted" style={s.beside}>{t('you')}</Text>}
      {canOpen && <ChevronDown size={18} color={c.onSurfaceFaint} strokeWidth={2.2} style={s.beside} />}
    </View>
  );
}

const s = StyleSheet.create({
  people: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 14 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 11, maxWidth: '100%' },
  beside: { marginLeft: -5 },
});
