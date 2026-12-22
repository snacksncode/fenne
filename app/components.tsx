import {
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronRight,
  Clock,
  CookingPot,
  Ellipsis,
  Search,
  ShoppingBasket,
  Snowflake,
  UserRound,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Calendar } from '@/components/calendar/calendar';
import { ProductSearch, type ProductChoice } from '@/components/product-search/product-search';
import { RecipePicker } from '@/components/recipe-picker/recipe-picker';
import { AddBar } from '@/components/ui/add-bar';
import { AisleHeader } from '@/components/ui/aisle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chips } from '@/components/ui/chips';
import { IconButton } from '@/components/ui/icon-button';
import { ListRow } from '@/components/ui/list-row';
import { Screen } from '@/components/ui/screen';
import { Segmented } from '@/components/ui/segmented';
import { SettingRow, SwitchRow } from '@/components/ui/setting-row';
import { Sheet } from '@/components/ui/sheet';
import { Empty, Pending } from '@/components/ui/states';
import { Stepper } from '@/components/ui/stepper';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { GUTTER } from '@/constants/layout';
import { ApiError } from '@/lib/errors';
import { showMessage } from '@/lib/message';
import { SheetHost, SheetRegister, useSheets } from '@/lib/sheet-context';

declare module '@/lib/sheet-context' {
  interface Sheets {
    'sample-products': object;
    'sample-recipes': object;
    'sample-calendar': object;
    'sample-product': object;
  }
}

const products: ProductChoice[] = [
  { key: '1', name: 'Chleb', aisle: 'pieczywo' },
  { key: '2', name: 'Banany', aisle: 'warzywa-i-owoce' },
  { key: '3', name: 'Ser żółty', aisle: 'nabial-i-jajka' },
  { key: '4', name: 'Ryż', aisle: 'suche-i-puszki' },
  { key: '5', name: 'Czarny pieprz', aisle: 'przyprawy' },
  { key: '6', name: 'Płyn do naczyń', aisle: 'chemia' },
  { key: '7', name: 'Pierś z kurczaka', aisle: 'mieso' },
  { key: '8', name: 'Łosoś', aisle: 'ryby' },
  { key: '9', name: 'Mąka pszenna', aisle: 'do-pieczenia' },
  { key: '10', name: 'Kawa ziarnista', aisle: 'napoje' },
];
const recipes = [
  { id: 1, name: 'Risotto z pieczarkami', detail: 'dokończy pieczarki', isIdea: true },
  { id: 2, name: 'Curry z kurczakiem', detail: 'ostatnio tydzień temu' },
  { id: 3, name: 'Zapiekanka makaronowa', detail: 'jeszcze nie było' },
];
const matches = (name: string, query: string) => name.toLowerCase().includes(query.trim().toLowerCase());

/** Every shared component in one place, only in development. Its texts are samples, so they are not translated. */
export default function ComponentsScreen() {
  // Its own sheets, so that samples do not get into the app.
  return (
    <SheetHost>
      <SheetRegister
        sheets={{
          'sample-products': ProductsSheet,
          'sample-recipes': RecipesSheet,
          'sample-calendar': CalendarSheet,
          'sample-product': ProductSheet,
        }}
      />
      <Samples />
    </SheetHost>
  );
}

function Samples() {
  const { present } = useSheets();
  const [bought, setBought] = useState<string[]>([]);
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState('move');
  const [isOn, setIsOn] = useState(true);
  const [amount, setAmount] = useState(2);
  const [text, setText] = useState('');

  const row = (name: string, props: Partial<Parameters<typeof ListRow>[0]> = {}) => {
    const isChecked = bought.includes(name);
    return (
      <ListRow
        name={name}
        action={{ icon: ChevronRight, label: `${name}: szczegóły`, onPress: () => void present('sample-product') }}
        {...props}
        check={{ ...props.check, isChecked }}
        isCrossedOut={isChecked}
        onPress={() => setBought(isChecked ? bought.filter((other) => other !== name) : [...bought, name])}
      />
    );
  };
  const later = (meal: string, days: string) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5, marginTop: 2 }}>
      <Text variant="detail" color="textMuted">
        {meal}
      </Text>
      <Badge icon={Clock}>{days}</Badge>
    </View>
  );

  return (
    <Screen
      title="Elementy"
      right={
        <>
          <IconButton icon={CalendarDays} label="Kalendarz" onPress={() => void present('sample-calendar')} />
          <IconButton icon={UserRound} label="Przepisy" onPress={() => void present('sample-recipes')} />
        </>
      }
      dock={<AddBar label="Co kupić?" onPress={() => void present('sample-products')} />}
    >
      <AisleHeader aisle="warzywa-i-owoce" name="Warzywa i owoce" />
      {row('Papryka', { detail: 'curry jutro' })}
      {row('Sałata', { detail: later('sałatka', 'za 3 dni'), check: { isChecked: false } })}
      {row('Pomidorki koktajlowe', {
        detail: later('sałatka', 'za 3 dni'),
        amount: '250 g',
        check: { isChecked: false },
      })}
      <AisleHeader aisle="ryby" name="Ryby" />
      {row('Łosoś', { detail: 'ryba z ryżem, za 4 dni', amount: '2 × 200 g', check: { isChecked: false } })}
      {row('Tuńczyk', { amount: '3 × 170 g', check: { isChecked: false } })}
      <AisleHeader aisle="nabial-i-jajka" name="Nabiał i jajka" />
      <ListRow
        name="Masło"
        detail="na naleśniki dziś, muffiny jutro i jeszcze 2"
        amount="ok. 340 g"
        amountDetail="wolne 180 g"
        onPress={() => void present('sample-product')}
      />

      <Group title="Przyciski">
        <Button icon={ShoppingBasket} title="Zakupy z Menu" onPress={() => showMessage({ text: 'Dodano 7 rzeczy', undo: () => {} })} />
        <Row>
          <Button variant="secondary" title="Popraw ilość" onPress={() => showMessage({ text: 'Zmienione' })} />
          <Button variant="secondary" icon={Snowflake} title="Zamrożone" onPress={() => {}} />
          <Button variant="secondary" title="Zapisuję" isLoading onPress={() => {}} />
          <Button variant="secondary" title="Nieczynny" isDisabled onPress={() => {}} />
          <Button variant="glass" icon={CalendarPlus} title="Do Menu" onPress={() => {}} />
          <Button variant="link" title="Cała historia" onPress={() => {}} />
        </Row>
        <Row>
          <IconButton icon={UserRound} label="Szkło" onPress={() => {}} />
          <IconButton icon={Ellipsis} variant="plain" label="Zwykły" onPress={() => {}} />
          <IconButton icon={Check} variant="quiet" label="Cichy" onPress={() => {}} />
          <IconButton icon={Check} variant="primary" label="Główny" onPress={() => {}} />
        </Row>
      </Group>

      <Group title="Wybór">
        <Chips
          isWrapped
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'Wszystkie' },
            { value: 'home', label: 'Z tego, co macie' },
            { value: 'quick', label: 'Szybkie' },
          ]}
        />
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: 'move', label: 'Przełóż' },
            { value: 'swap', label: 'Zamień' },
          ]}
        />
        <Stepper
          value={`${amount} × 500 g`}
          onLess={amount > 1 ? () => setAmount(amount - 1) : undefined}
          onMore={() => setAmount(amount + 1)}
        />
        <View>
          <SettingRow label="Jedno opakowanie" explanation="Lista powie, ile wziąć z półki, a Fenne policzy, co zostanie.">
            <Text variant="strong">500 g</Text>
          </SettingRow>
          <SwitchRow label="Zawsze jest w domu" value={isOn} onChange={setIsOn} />
        </View>
      </Group>

      <Group title="Pola">
        <TextField icon={Search} placeholder="np. pierś" accessibilityLabel="Szukaj" value={text} onChangeText={setText} />
        <TextField label="Jedno opakowanie" suffix="g" keyboardType="number-pad" defaultValue="500" />
        <TextField label="E-mail" error="Ten e-mail ma już konto." defaultValue="gaba@example.com" />
      </Group>

      <Group title="Stany">
        <Pending query={{ error: null, fetchStatus: 'fetching', refetch }} />
        <Pending query={{ error: null, fetchStatus: 'paused', refetch }} />
        <Pending query={{ error: new ApiError(500, {}), fetchStatus: 'idle', refetch }} />
        <Empty icon={CookingPot} text="Nic tu nie pasuje" />
      </Group>
    </Screen>
  );
}

const refetch = async () => {
  showMessage({ text: 'Próbuję jeszcze raz' });
  return undefined as never;
};

const Row = ({ children }: { children: ReactNode }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
);

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={{ paddingHorizontal: GUTTER, paddingTop: 28, gap: 12 }}>
    <Text variant="section">{title}</Text>
    {children}
  </View>
);

function ProductsSheet() {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <Sheet title="Co kupić?" isTall>
      <ProductSearch
        query={query}
        onQueryChange={setQuery}
        placeholder="np. pierś"
        products={products.filter(({ name }) => matches(name, query))}
        picked={picked}
        onPick={({ key }) => setPicked(picked.includes(key) ? picked.filter((other) => other !== key) : [...picked, key])}
        onCreate={(name) => showMessage({ text: `Dodano: ${name}`, undo: () => {} })}
      />
    </Sheet>
  );
}

function RecipesSheet() {
  const { dismiss } = useSheets();
  const [query, setQuery] = useState('');
  return (
    <Sheet title="Danie na jutro" isTall>
      <RecipePicker
        query={query}
        onQueryChange={setQuery}
        placeholder="przepis albo nazwa"
        recipes={recipes.filter(({ name }) => matches(name, query))}
        onPick={() => void dismiss('sample-recipes')}
        onPickText={() => void dismiss('sample-recipes')}
      />
    </Sheet>
  );
}

function CalendarSheet() {
  const [month, setMonth] = useState('2026-12-01');
  const [selected, setSelected] = useState<string>();
  return (
    <Sheet title="Miesiąc">
      <Calendar
        month={month}
        onMonthChange={setMonth}
        selected={selected}
        onSelect={setSelected}
        min="2026-12-05"
        meals={{ '2026-12-19': 1, '2026-12-22': 2, '2026-12-23': 3, '2026-12-24': 5 }}
      />
    </Sheet>
  );
}

function ProductSheet() {
  const [amount, setAmount] = useState(1);
  return (
    <Sheet title="Papryka" footer={<Button title="Zapisz" onPress={() => showMessage({ text: 'Zapisane', undo: () => {} })} />}>
      <Stepper
        value={`${amount} szt.`}
        onLess={amount > 1 ? () => setAmount(amount - 1) : undefined}
        onMore={() => setAmount(amount + 1)}
      />
      <ListRow isInSheet name="Curry z kurczakiem" detail="jutro" amount="1" onPress={() => {}} />
      <ListRow isInSheet name="Sałatka z kurczakiem" detail="za 3 dni" amount="2" onPress={() => {}} />
    </Sheet>
  );
}
