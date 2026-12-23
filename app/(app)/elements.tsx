import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AmountDial } from '@/components/native/amount-dial';
import { Button } from '@/components/native/button';
import { Calendar } from '@/components/native/calendar';
import { Check } from '@/components/native/check';
import { DoneTile, EmptyTile } from '@/components/native/empty-tile';
import { ErrorLine } from '@/components/native/error-line';
import { Field } from '@/components/native/field';
import { Page } from '@/components/native/page';
import { Row, type RowAction } from '@/components/native/row';
import { RoundButton } from '@/components/native/round-button';
import { INSET, Placed, Section, SectionHeader } from '@/components/native/section';
import { SkeletonRows } from '@/components/native/skeleton';
import { Empty, Failed } from '@/components/native/states';
import { SwitchRow } from '@/components/native/switch-row';
import { aisleColors } from '@/constants/colors';
import { useToday } from '@/hooks/use-today';
import { ApiError } from '@/lib/errors';
import { showError, showMessage } from '@/lib/message';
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
const broken = Object.assign(new ApiError(500, {}), { requestId: 'ab12cd34-0000' });
const lost = new Error('Network request failed');
const wait = () => new Promise((resolve) => setTimeout(resolve, 1500));
const tiles = { flexDirection: 'row', flexWrap: 'wrap', gap: 20, marginHorizontal: INSET, marginTop: 8 } as const;
const LONG = 'Makaron pełnoziarnisty świderki z mąki orkiszowej z upraw ekologicznych bez dodatku soli';
const WORD = 'Konstantynopolitańczykowianeczkowatościowy';
const sizes = ['250 g', '500 g', '1 kg'].map((label) => ({ value: label, label }));

/** Every element of `components/native`, only in development. Its texts are samples, so they are not translated. */
export default function ElementsScreen() {
  const { present } = useSheets();
  const [isBought, setIsBought] = useState(false);
  const { t } = useTranslation();
  const today = useToday();
  const [month, setMonth] = useState(today);
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(0);
  const send = async () => {
    setSent((count) => count + 1);
    setIsSending(true);
    await wait();
    setIsSending(false);
  };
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
      <SectionHeader title={`Wysyłanie: ${sent}`} />
      <View style={{ flexDirection: 'row', gap: 8, marginHorizontal: INSET }}>
        <Button title="Zapisz" variant="main" isLoading={isSending} onPress={send} />
        <Button title="Wyślij kod" isLoading={isSending} onPress={send} />
        <RoundButton symbol="check" label="Zapisz" isMain isBusy={isSending} onPress={send} />
        <RoundButton symbol="close" label="Zamknij" isBusy={isSending} onPress={send} />
      </View>
      <Section title="Komunikaty">
        <Row name="Brak połączenia" onPress={() => showError(lost, t)} />
        <Row name="Błąd serwera" onPress={() => showError(broken, t)} />
      </Section>
      <Section title="Błędy w formularzu">
        <Field accessibilityLabel="E-mail" label="E-mail" defaultValue="ola@" error="Sprawdź adres e-mail." />
        <Field accessibilityLabel="Waga" label="Waga opakowania po odsączeniu zalewy" defaultValue="1000000000" suffix="g" />
      </Section>
      <ErrorLine isLarge style={{ marginHorizontal: INSET, marginTop: 16 }}>
        Nie udało się zapisać przepisu. Coś się u nas zepsuło. Spróbuj za chwilę.
      </ErrorLine>
      <Section title="Za długo">
        <Row name={LONG} value="1 000 000 000 g" leading={<Check isChecked={false} />} onPress={() => {}} />
        <Row name={WORD} value="1000000000000000000000000000 szt." leading={<Check isChecked={false} />} onPress={() => {}} />
        <Row name={LONG} detail={`${LONG}, ${LONG}`} action="Rozdziel" onPress={() => {}} />
        <Row name={WORD} value={LONG} isLink onPress={() => {}} />
      </Section>
      <Button title={LONG} onPress={() => {}} style={{ marginHorizontal: INSET, marginTop: 10 }} />
      <AmountDial label="Ilość" value={1234567.25} unit="opakowań" step={1} error="Ta wartość jest nieprawidłowa." onChange={() => {}} />
      <Calendar
        month={month}
        onMonthChange={setMonth}
        selected={today}
        marks={Object.fromEntries([1, 2, 3, 5].map((count, index) => [`${month.slice(0, 7)}-1${index}`, String(count)]))}
        onSelect={() => {}}
      />
      <SectionHeader title="Wczytywanie: Lista" />
      <SkeletonRows count={2} start="check" hasValue />
      <SectionHeader title="W domu" />
      <SkeletonRows count={2} start="tile" hasValue />
      <SectionHeader title="Menu" />
      <SkeletonRows count={2} start="date" hasDetail hasPhoto />
      <SectionHeader title="Przepisy" />
      <SkeletonRows count={2} start="letter" hasPhoto />
      <SectionHeader title="Bez znaku" />
      <SkeletonRows count={2} hasDetail />
      <Failed isSmall error={broken} what="Nie udało się wczytać historii." onRetry={wait} />
      <Failed error={lost} what="Nie udało się wczytać przepisów." onRetry={wait} />
      <SectionHeader title="Jeszcze pusto" />
      <View style={tiles}>
        {(['list', 'home', 'recipe', 'calendar', 'product', 'history'] as const).map((symbol) => (
          <EmptyTile key={symbol} symbol={symbol} tone="new" />
        ))}
      </View>
      <SectionHeader title="Zrobione" />
      <View style={tiles}>
        <DoneTile symbol="list" />
        <DoneTile symbol="home" />
      </View>
      <SectionHeader title="Nie pasuje, zniknęło, błąd" />
      <View style={tiles}>
        {(['search', 'freeze', 'reminder', 'product', 'warning', 'offline'] as const).map((symbol) => (
          <EmptyTile key={symbol} symbol={symbol} tone="quiet" />
        ))}
      </View>
      <Empty isDone symbol="list" text="Wszystko kupione" detail="To, co odhaczyliście, jest już w domu." action={{ label: 'Wyczyść kupione', onPress: () => {} }} />
      <Empty isQuiet symbol="freeze" text="Nic nie jest zamrożone" action={{ label: 'Pokaż wszystko', onPress: () => {} }} />
      <Empty symbol="recipe" text="Nie ma jeszcze przepisów" detail="Dodaj pierwszy, a potem wybierzesz go do Menu." />
      <Empty symbol="search" text="Nic nie pasuje do „papryczki”" action={{ label: 'Wyczyść', onPress: () => {} }} />
      <Empty symbol="list" text="Pusta Lista" action={{ label: 'Dodaj', onPress: () => {} }} />
      {Object.keys(aisleColors).map((id) => (
        <SectionHeader key={id} title={id} aisle={id} />
      ))}
    </Page>
  );
}
