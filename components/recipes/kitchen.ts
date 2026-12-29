import { SPICES } from '@/constants/aisles';
import type { IngredientDTO } from '@/data/recipes';

export const isSpice = ({ product }: IngredientDTO) => product.aisle === SPICES;
