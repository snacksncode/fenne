/// <reference types="jest" />
import { onlineManager } from '@tanstack/react-query';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { RecipePhoto } from '@/components/recipes/recipe-photo';

jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('@/lib/api', () => ({ getBaseUrl: () => '' }));
jest.mock('@/lib/session', () => ({ getSession: () => ({ token: '' }) }));

const recipe = { id: 7, photo_id: 3 };
let screen: ReactTestRenderer;
const image = () => screen.root.findAll(({ type }) => String(type) === 'Image')[0]?.props;
const fail = () => act(() => image().onError());

afterEach(() => act(() => screen.unmount()));

it('leaves no frame when it cannot be loaded, until the connection is back', () => {
  act(() => { screen = create(<RecipePhoto recipe={recipe} />); });
  fail();
  expect(screen.toJSON()).toBeNull();
  act(() => { onlineManager.setOnline(false); onlineManager.setOnline(true); });
  expect(image().source.uri).toBe('/api/recipes/7/photo/thumbnail?v=3');
});

it('shows a new photo after one that failed', () => {
  act(() => { screen = create(<RecipePhoto recipe={recipe} />); });
  fail();
  act(() => screen.update(<RecipePhoto recipe={{ id: 7, photo_id: 4 }} />));
  expect(image().source.uri).toContain('v=4');
});

it('stays with the small one when the large one fails, and gives up when both do', () => {
  const onLost = jest.fn();
  act(() => { screen = create(<RecipePhoto recipe={recipe} size="full" onLost={onLost} />); });
  fail();
  expect(image().source.uri).toContain('thumbnail');
  expect(onLost).not.toHaveBeenCalled();
  fail();
  expect(onLost).toHaveBeenCalledTimes(1);
});
