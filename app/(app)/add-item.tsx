import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AddItemScreen } from '@/components/add-item/add-item-screen';
import { useHomeAdding } from '@/components/add-item/use-home-adding';
import { useListAdding } from '@/components/add-item/use-list-adding';
import { Question } from '@/components/ui/question';
import { useList } from '@/data/list';
import { findOpenRow } from '@/data/list-rows';

/** Adds to the List or to what is at home. `text` is what was already written elsewhere. */
export default function AddItem() {
  const { where, text = '' } = useLocalSearchParams<{ where?: string; text?: string }>();
  return where === 'home' ? <AddToHome start={text} /> : <AddToList start={text} />;
}

function AddToList({ start }: { start: string }) {
  const adding = useListAdding();
  const { data: rows } = useList();
  const [listed] = useState(rows ?? []);
  return <AddItemScreen where="list" start={start} adding={adding} isUseless={(option) => !!findOpenRow(listed, option)} />;
}

function AddToHome({ start }: { start: string }) {
  const { t } = useTranslation('home');
  const { adding, similar, combine, refuse } = useHomeAdding();
  return (
    <AddItemScreen
      where="home"
      start={start}
      adding={adding}
      question={
        similar && (
          <Question answers={[{ label: t('same_yes'), onPress: combine }, { label: t('same_no'), onPress: refuse }]}>
            {t('same', { name: similar.added.name, other: similar.other.name })}
          </Question>
        )
      }
    />
  );
}
