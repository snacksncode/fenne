import { useEffect } from 'react';
import { act, create } from 'react-test-renderer';
import { ApiError } from '@/lib/errors';
import type { RecipeDraft } from '@/lib/recipe-draft';
import { useSaveRecipe } from './use-save-recipe';

const mockPost = jest.fn();
const mockPatch = jest.fn();
jest.mock('@/data/recipes', () => ({
  useCreateRecipe: () => ({ mutateAsync: mockPost }),
  useUpdateRecipe: () => ({ mutateAsync: mockPatch }),
}));

const base: RecipeDraft = {
  name: 'Leczo', effort: 'normal', notes: null, reminder_text: null,
  ingredients: [{ product_id: 5, name: 'Papryka', label: null, quantity: 4, unit: 'szt.' }],
};
const lost = new TypeError('Network request failed');

let saving: ReturnType<typeof useSaveRecipe>;
function Screen() {
  const current = useSaveRecipe();
  useEffect(() => { saving = current; });
  return null;
}
/** The draft on the phone. */
let draft: RecipeDraft;
const add = () => saving.add(draft, async (request) => { draft = { ...draft, request }; });

beforeEach(() => {
  mockPost.mockReset().mockResolvedValue({ id: 7 });
  mockPatch.mockReset().mockResolvedValue({ id: 7 });
  draft = base;
  act(() => { create(<Screen />); });
});

it('sends only what this person has changed', async () => {
  await saving.change(7, base, { ...base, effort: 'quick' });
  expect(mockPatch.mock.calls).toEqual([[{ id: 7, effort: 'quick' }]]);
});

it('sends nothing when only the photo is new', async () => {
  await saving.change(7, base, { ...base, photo: 'file://a.jpg' });
  expect(mockPatch).not.toHaveBeenCalled();
});

it('makes one recipe when the answer was lost, also after closing the app', async () => {
  mockPost.mockRejectedValueOnce(lost);
  await expect(add()).rejects.toThrow();
  draft = JSON.parse(JSON.stringify(draft));
  expect(await add()).toBe(7);
  expect(mockPost.mock.calls[1]).toEqual(mockPost.mock.calls[0]);
  expect(mockPatch).not.toHaveBeenCalled();
});

it('has the request on the phone before it is sent', async () => {
  let kept: RecipeDraft['request'];
  mockPost.mockImplementationOnce(async () => { kept = draft.request; return { id: 7 }; });
  await add();
  expect(kept).toEqual({ id: expect.any(String), sent: expect.objectContaining({ name: 'Leczo' }) });
});

it('does not lose what was changed after a lost answer', async () => {
  mockPost.mockRejectedValueOnce(lost);
  await expect(add()).rejects.toThrow();
  draft = { ...draft, name: 'Leczo z cukinią' };
  await add();
  expect(mockPost.mock.calls[1]).toEqual(mockPost.mock.calls[0]);
  expect(mockPatch.mock.calls).toEqual([[{ id: 7, name: 'Leczo z cukinią' }]]);
});

it('sends the corrected recipe after a refusal', async () => {
  mockPost.mockRejectedValueOnce(new ApiError(422, { name: ['invalid'] }));
  await expect(add()).rejects.toThrow();
  draft = { ...draft, name: 'Lecso' };
  await add();
  expect(mockPost.mock.calls[1]![0]).toMatchObject({ name: 'Lecso' });
  expect(mockPatch).not.toHaveBeenCalled();
});

it('neither stops on a version that crashes the server nor loses a change when it was saved', async () => {
  mockPost.mockRejectedValueOnce(new ApiError(500, {}));
  await expect(add()).rejects.toThrow();
  draft = { ...draft, name: 'Lecso' };
  await add();
  const [first, second] = mockPost.mock.calls.map(([recipe]) => recipe);
  expect(second).toEqual({ ...first, name: 'Lecso' });
  expect(mockPatch.mock.calls).toEqual([[{ id: 7, name: 'Lecso' }]]);
});
