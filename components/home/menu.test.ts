/// <reference types="jest" />
import { homeMenu } from '@/components/home/menu';
import type { HomeItemDTO } from '@/data/home';
import type { ProductDTO } from '@/data/products';

const home = [{ fresh: 1 }] as HomeItemDTO[];
const products = [{ id: 1 }] as ProductDTO[];

it('offers everything when something is at home', () => {
  const all = { filters: ['all', 'frozen', 'remind'], hasProducts: true };
  expect(homeMenu('all', home, products)).toEqual(all);
  expect(homeMenu('all', home)).toEqual(all);
});

it('leaves only the products when nothing is at home', () => {
  expect(homeMenu('all', [], products)).toEqual({ filters: [], hasProducts: true });
});

it('keeps the filter that is on, to turn it off', () => {
  expect(homeMenu('frozen', [], products).filters).toEqual(['all', 'frozen']);
  expect(homeMenu('remind', [], []).filters).toEqual(['all', 'remind']);
});

it('is empty in a new household and before the data is there', () => {
  const nothing = { filters: [], hasProducts: false };
  expect(homeMenu('all', [], [])).toEqual(nothing);
  expect(homeMenu('all')).toEqual(nothing);
  expect(homeMenu('all', [])).toEqual(nothing);
});
