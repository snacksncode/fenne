import { Platform } from 'react-native';

/** The colour of what somebody writes with. iOS makes the marked words lighter by itself, and Android would cover them with the full colour. */
export const caret = (color: string) =>
  Platform.OS === 'ios' ? { selectionColor: color } : { cursorColor: color, selectionHandleColor: color, selectionColor: `${color}55` };
