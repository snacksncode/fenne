/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, create } from 'react-test-renderer';
import { useConfirmStock, type HomeItemDTO } from './home';
import { keys } from './keys';

const mockChange = jest.fn();
jest.mock('@/lib/changes', () => ({ ...jest.requireActual('@/lib/changes'), useChange: () => mockChange }));

const item = { product: { id: 1, name: 'Chleb', aisle: 'pieczywo', unit: 'szt.', remind: false, pack_size: null }, needed: 0 };

it.each([
  ['only in the freezer', 0, 2, 0],
  ['in the freezer and outside', 1, 2, 1],
  ['nowhere', 0, 0, 1],
  ['outside in an unknown amount', null, 0, 1],
])('"Mamy" for something %s', (_, fresh, frozen, times) => {
  mockChange.mockClear();
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  client.setQueryData(keys.home, [{ ...item, fresh, frozen } as HomeItemDTO]);
  let confirm!: ReturnType<typeof useConfirmStock>;
  const Probe = () => {
    confirm = useConfirmStock();
    return null;
  };
  act(() => void create(<QueryClientProvider client={client}><Probe /></QueryClientProvider>));
  act(() => confirm(1));
  expect(mockChange).toHaveBeenCalledTimes(times);
  client.clear();
});
