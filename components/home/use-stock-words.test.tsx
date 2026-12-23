/// <reference types="jest" />
import { changeLanguage } from 'i18next';
import { act, create } from 'react-test-renderer';
import '@/i18n';
import type { HomeItemDTO } from '@/data/home';
import { useStockWords } from './use-stock-words';

jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-04' }));

it.each([
  ['g', null, 99999999999999, 'ponad 100 kg'],
  ['ml', 1000, 99999999999999, 'ponad 100 l'],
  ['szt.', null, 99999999999999, 'ponad 1000 sztuk'],
  ['szt.', null, 4, '4 sztuki'],
  ['g', null, null, ''],
] as const)('says how much of %s there is so that it fits in a row', async (unit, pack_size, fresh, text) => {
  await changeLanguage('pl');
  let words!: ReturnType<typeof useStockWords>;
  const Probe = () => {
    words = useStockWords();
    return null;
  };
  act(() => void create(<Probe />));
  expect(words.amount({ product: { unit, pack_size }, fresh } as HomeItemDTO, 'fresh').replace(/\s/g, ' ')).toBe(text);
});
