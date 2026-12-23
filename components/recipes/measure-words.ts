import { nameKey } from '@/utils/name-key';

/** The words of `Fenne::IngredientParser` on the server, so that what is typed and what is imported mean the same. */

/** Nobody writes them without a number. */
const WEIGHTS = {
  g: 'g gr gram gramy grama gramów grams gramme grammes',
  dag: 'dag dkg deka',
  kg: 'kg kilo kilogram kilogramy kilograma kilogramów kilograms',
  ml: 'ml mililitr mililitry mililitrów millilitre millilitres milliliter milliliters',
  l: 'l litr litry litra litrów litre litres liter liters',
};
const SPOONS = {
  łyżka: 'łyżka łyżki łyżek łyżkę tbsp tbsps tbs tablespoon tablespoons',
  łyżeczka: 'łyżeczka łyżeczki łyżeczek łyżeczkę tsp tsps teaspoon teaspoons',
  szklanka: 'szklanka szklanki szklanek szklankę szkl cup cups',
};
/** Parts of a plant or an animal. In English they also stand after the name: "2 garlic cloves". */
const PARTS = {
  główka: 'główka główki główek head heads',
  ząbek: 'ząbek ząbki ząbka ząbków clove cloves',
  łodyga: 'łodyga łodygi łodyg stalk stalks',
  gałązka: 'gałązka gałązki gałązek sprig sprigs',
  listek: 'listek listki listka listków liść liście liścia liści leaf leaves',
  laska: 'laska laski lasek stick sticks',
  pierś: 'pierś piersi breast breasts',
  filet: 'filet filety fileta filetu filetów fillet fillets',
};
const PORTIONS = {
  garść: 'garść garści garście garstka handful handfuls',
  pęczek: 'pęczek pęczki pęczka pęczków bunch bunches',
  plaster: 'plaster plastry plastra plastrów plasterek plasterki plasterków slice slices rasher rashers',
  kromka: 'kromka kromki kromek',
  kawałek: 'kawałek kawałki kawałka kawałków chunk chunks',
  płat: 'płat płaty płata płatów sheet sheets',
  arkusz: 'arkusz arkusze arkusza arkuszy',
  szczypta: 'szczypta szczypty szczypt szczyptę pinch pinches dash',
};
/** The last one is a pack, which is one piece of a product. */
const CONTAINERS = {
  kulka: 'kulka kulki kulek ball balls',
  kostka: 'kostka kostki kostek kostkę block blocks',
  puszka: 'puszka puszki puszek puszkę can cans tin tins',
  torebka: 'torebka torebki torebek torebkę sachet sachets',
  woreczek: 'woreczek woreczki woreczka woreczków',
  opakowanie: 'opakowanie opakowania opakowań paczka paczki paczek paczkę słoik słoika słoiki słoików butelka butelki butelek karton kartonu kartony kartonik package packages packet packets pack packs pkg jar jars bottle bottles carton cartons tub tubs',
};
const PIECES = {
  // The app itself calls it a piece, and `kawałek` a chunk.
  'szt.': 'szt sztuka sztuki sztuk pc pcs piece pieces',
};
const IMPERIAL = {
  oz: 'oz ounce ounces',
  lb: 'lb lbs pound pounds',
  'fl oz': 'floz',
};

const read = (measures: Record<string, string>) =>
  Object.entries(measures).flatMap(([id, words]) => words.split(' ').map((word): [string, string] => [nameKey(word), id]));
/** From the ones that are typed most often, for a word that is not finished yet. */
const WORDS = [WEIGHTS, SPOONS, PARTS, PORTIONS, CONTAINERS, PIECES, IMPERIAL].flatMap(read);
const IDS = new Map(WORDS);

const toKey = (word: string) => nameKey(word).replace(/\.$/, '');

/** The id of the measure that a word means, e.g. "łyżki" or "tbsp". */
export const measureOf = (word: string) => IDS.get(toKey(word)) ?? null;

/** "2 ły" is still being written. */
export const measureBeginning = (word: string) => WORDS.find(([one]) => toKey(word) && one.startsWith(toKey(word)))?.[1] ?? null;

export const isPart = (measure: string) => measure in PARTS;
export const needsNumber = (measure: string) => measure in WEIGHTS || measure in IMPERIAL || measure in PIECES;
