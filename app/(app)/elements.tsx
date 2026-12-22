import { useState } from 'react';
import { View } from 'react-native';
import { AmountDial } from '@/components/native/amount-dial';
import { Button } from '@/components/native/button';
import { Check } from '@/components/native/check';
import { Page } from '@/components/native/page';
import { Row, type RowAction } from '@/components/native/row';
import { INSET, Placed, Section, SectionHeader } from '@/components/native/section';
import { Empty } from '@/components/native/states';
import { SwitchRow } from '@/components/native/switch-row';
import { aisleColors } from '@/constants/colors';
import { showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

const actions: RowAction[] = [
  { label: 'Zmień', symbol: 'edit', isInSwipe: true, onPress: () => {} },
  { label: 'Kup część', symbol: 'part', choices: [{ label: '1 szt.', onPress: () => {} }] },
  {
    label: 'Usuń',
    symbol: 'trash',
    isInSwipe: true,
    isDestructive: true,
    onPress: () => showMessage({ text: 'Usunięte: Papryka', undo: () => {} }),
  },
];
const sizes = ['250 g', '500 g', '1 kg'].map((label) => ({ value: label, label }));

/** Every element of `components/native`, only in development. Its texts are samples, so they are not translated. */
export default function ElementsScreen() {
  const { present } = useSheets();
  const [isBought, setIsBought] = useState(false);
  const [isOn, setIsOn] = useState(true);
  const [amount, setAmount] = useState(2);
  const [pack, setPack] = useState('500 g');
  const [query, setQuery] = useState('');
  const choosePack = async () =>
    setPack((await present('choice', { data: { title: 'Opakowanie', options: sizes, value: pack } })) ?? pack);
  return (
    <Page
      isTab
      title="Elementy"
      search={{ placeholder: 'Szukaj', onChange: setQuery }}
      add={{ label: 'Dodaj', onPress: () => {} }}
      buttons={[
        {
          label: 'Więcej',
          symbol: 'more',
          items: [
            { label: 'Wszystko', isOn: true, onPress: () => {} },
            { label: 'Zamrożone', symbol: 'freeze', onPress: () => {} },
          ],
        },
      ]}
    >
      <AmountDial label="Ilość" value={amount} unit="szt." step={1} min={1} onChange={setAmount} />
      <SectionHeader title="Warzywa i owoce" aisle="warzywa-i-owoce" />
      <Placed isFirst isLast={false}>
        <Row
          name="Papryka"
          query={query}
          value="2 szt."
          isChecked={isBought}
          isMuted={isBought}
          leading={<Check isChecked={isBought} />}
          actions={actions}
          onPress={() => setIsBought(!isBought)}
        />
      </Placed>
      <Placed isFirst={false} isLast>
        <Row
          name="Łosoś"
          note="za 4 dni"
          value="200 g"
          isChecked={false}
          leading={<Check isChecked={false} />}
          onPress={() => {}}
        />
      </Placed>
      <Section title="Wiersze">
        <Row name="Opakowanie" value={pack} isLink onPress={() => void choosePack()} />
        <SwitchRow name="Przypominaj" value={isOn} onChange={setIsOn} />
        <Row name="Dodaj przelicznik" tone="tint" onPress={() => {}} />
        <Row name="Usuń produkt" tone="destructive" onPress={() => {}} />
      </Section>
      <Button
        title="Mamy"
        variant="chosen"
        symbol="check"
        onPress={() => {}}
        style={{ marginHorizontal: INSET, marginTop: 20 }}
      />
      <Button title="Nie ma" onPress={() => {}} style={{ marginHorizontal: INSET, marginTop: 10 }} />
      <View style={{ flexDirection: 'row', gap: 8, marginHorizontal: INSET, marginTop: 10 }}>
        <Button title="Do Menu" variant="glass" symbol="calendar" onPress={() => {}} style={{ flex: 1 }} />
        <Button title="Gotuj" variant="main" onPress={() => {}} style={{ flex: 1 }} />
      </View>
      <Section title="Karta" isCard>
        <Row name="Pierś z kurczaka" value="500 g" onPress={() => {}} />
        <Row name="Mleko kokosowe" value="400 ml" onPress={() => {}} />
      </Section>
      <Empty symbol="list" text="Pusta Lista" action={{ label: 'Dodaj', onPress: () => {} }} />
      {Object.keys(aisleColors).map((id) => (
        <SectionHeader key={id} title={id} aisle={id} />
      ))}
    </Page>
  );
}
