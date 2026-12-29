import { createContext, useContext } from 'react';
import { StyleSheet, useColorScheme, type TextStyle, type ViewStyle } from 'react-native';
import { families, palettes, type Colors } from '@/constants/colors';

type Surface = 'screen' | 'sheet';
/** Set by `BottomSheet` and by the modal screens, so that the same components also look right inside them. */
export const SurfaceContext = createContext<Surface>('screen');

const useMode = () => (useColorScheme() === 'dark' ? 'dark' : 'light');

export function useColors(other?: Surface): Colors {
  const surface = useContext(SurfaceContext);
  return palettes[useMode()][other ?? surface];
}

/** A card on the page. */
export function useCard() {
  const c = useColors();
  return { backgroundColor: c.card, borderColor: c.cardOutline };
}

/** Of a time of the day: `useMealColors().dinner.tile`. */
export const useMealColors = () => families[useMode()].meals;
/** Of all the aisles, for what has one of their colors without being an aisle. */
export const useAislePalettes = () => families[useMode()].aisles;
/** Of an aisle, by its id in the catalogue. An unknown one is grey. */
export function useAisleColors(id: string) {
  const aisles = useAislePalettes();
  return aisles[id] ?? aisles.inne!;
}

const allColors = [...new Set(Object.values(palettes).flatMap((palette) => Object.values(palette)))];

/** `const useStyles = createStyles((colors) => ({ ... }))` below the component and `const styles = useStyles()` in it. */
export function createStyles<Styles extends Record<string, ViewStyle | TextStyle>>(create: (colors: Colors) => Styles) {
  const sheets = new Map(allColors.map((colors) => [colors, StyleSheet.create(create(colors))]));
  return function useStyles() {
    return sheets.get(useColors())!;
  };
}
