import { createContext, useContext } from 'react';
import { StyleSheet, useColorScheme, type TextStyle, type ViewStyle } from 'react-native';
import { palettes, type Colors } from '@/constants/colors';

/** Set by `Sheet` and by a card, so that the same components also look right inside it. */
export const SurfaceContext = createContext<'screen' | 'sheet' | 'card'>('screen');

export function useColors(): Colors {
  const surface = useContext(SurfaceContext);
  return palettes[useColorScheme() === 'dark' ? 'dark' : 'light'][surface];
}

const allColors = Object.values(palettes).flatMap((palette) => Object.values(palette));

/** `const useStyles = createStyles((colors) => ({ ... }))` below the component and `const styles = useStyles()` in it. */
export function createStyles<Styles extends Record<string, ViewStyle | TextStyle>>(create: (colors: Colors) => Styles) {
  const sheets = new Map(allColors.map((colors) => [colors, StyleSheet.create(create(colors))]));
  return function useStyles() {
    return sheets.get(useColors())!;
  };
}
