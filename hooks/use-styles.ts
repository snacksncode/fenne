import { createContext, useContext } from 'react';
import { StyleSheet, useColorScheme, type TextStyle, type ViewStyle } from 'react-native';
import { families, palettes, type Colors } from '@/constants/colors';

type Surface = 'screen' | 'sheet';
export const SurfaceContext = createContext<Surface>('screen');

const useMode = () => (useColorScheme() === 'dark' ? 'dark' : 'light');

export function useColors(other?: Surface): Colors {
  const surface = useContext(SurfaceContext);
  return palettes[useMode()][other ?? surface];
}

export function useCard() {
  const c = useColors();
  return { backgroundColor: c.card, borderColor: c.cardOutline };
}

export const useMealColors = () => families[useMode()].meals;
export const useAislePalettes = () => families[useMode()].aisles;
export function useAisleColors(id: string) {
  const aisles = useAislePalettes();
  return aisles[id] ?? aisles.inne!;
}

const allColors = [...new Set(Object.values(palettes).flatMap((palette) => Object.values(palette)))];

export function createStyles<Styles extends Record<string, ViewStyle | TextStyle>>(create: (colors: Colors) => Styles) {
  const sheets = new Map(allColors.map((colors) => [colors, StyleSheet.create(create(colors))]));
  return function useStyles() {
    return sheets.get(useColors())!;
  };
}
