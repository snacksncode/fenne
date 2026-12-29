/// <reference types="jest" />
import { sizeToRead } from './import-photos';

jest.mock('expo-image-manipulator', () => ({}));

it.each([
  ['a photo', 4032, 3024, 2048, 2048],
  ['a screenshot of one screen', 1206, 2622, 2048, 2048],
  ['a screenshot of a whole page', 1206, 9000, 1080, 8000],
])('gives %s a place where its letters stay clear', (_, width, height, maxWidth, maxHeight) =>
  expect(sizeToRead(width, height)).toEqual({ maxWidth, maxHeight })
);
