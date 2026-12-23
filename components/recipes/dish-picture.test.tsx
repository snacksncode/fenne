/// <reference types="jest" />
import { onlineManager } from '@tanstack/react-query';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { DishPicture } from '@/components/recipes/dish-picture';

jest.mock('react-native-reanimated', () => ({ __esModule: true, default: { View: 'AnimatedView' } }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('@/lib/api', () => ({ getBaseUrl: () => '' }));
jest.mock('@/lib/session', () => ({ getSession: () => ({ token: '' }) }));
jest.mock('@/components/recipes/dish-placeholder', () => ({ DishPlaceholder: 'DishPlaceholder' }));
jest.mock('@/components/menu/meal-times', () => ({ useMealTime: (category: string) => ({ icon: `icon-${category}` }) }));

const recipe = { id: 7, photo_id: 3 };
let screen: ReactTestRenderer;
const show = (props: Parameters<typeof DishPicture>[0]) => act(() => { screen = create(<DishPicture {...props} />); });
const count = (name: string) => screen.root.findAll(({ type }) => String(type) === name).length;
const shown = () => ({ photo: count('Image'), placeholder: count('DishPlaceholder') });

afterEach(() => act(() => screen.unmount()));

it('shows the photo of a dish', () => {
  show({ recipe });
  expect(shown()).toEqual({ photo: 1, placeholder: 0 });
});

it.each([undefined, { id: 7, photo_id: null }])('has something in the place of a photo that is not there', (without) => {
  show({ recipe: without });
  expect(shown()).toEqual({ photo: 0, placeholder: 1 });
});

it('has it also when the photo cannot be loaded, until the connection is back', () => {
  show({ recipe });
  act(() => screen.root.findAll(({ type }) => String(type) === 'Image')[0].props.onError());
  expect(shown()).toEqual({ photo: 0, placeholder: 1 });
  act(() => { onlineManager.setOnline(false); onlineManager.setOnline(true); });
  expect(shown()).toEqual({ photo: 1, placeholder: 0 });
});

it('has the same badge on a photo and on what stands in for it, and only for a planned dish', () => {
  show({ recipe, category: 'dinner' });
  expect(count('icon-dinner')).toBe(1);
  act(() => screen.unmount());
  show({ category: 'dinner' });
  expect(count('icon-dinner')).toBe(1);
  act(() => screen.unmount());
  show({ recipe });
  expect(count('icon-dinner')).toBe(0);
});
