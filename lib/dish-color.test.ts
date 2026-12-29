import { families, palettes } from '@/constants/colors';
import { dishColor, tintOf } from '@/lib/dish-color';

const chicken = families.light.aisles.mieso!.tile;
const colorOf = (name: string) => dishColor(chicken, palettes.light.screen.card, tintOf(name));

it('gives a dish always the same color, and not one to all dishes of the same ingredient', () => {
  expect(colorOf('Burrito ')).toBe(colorOf('Burrito'));
  const dishes = ['Biryani inspired shredded chicken', 'Buckwheat feat. chicken and dried tomatos', 'Burrito', 'Carbonara', 'Chinese Noodles'];
  expect(new Set(dishes.map(colorOf)).size).toBeGreaterThan(1);
});
