import { useColors } from '@/hooks/use-styles';

/** Notes look the same when they are read and written. */
export function useNotesStyle() {
  const { text, textMuted } = useColors();
  return {
    text: { fontFamily: 'Satoshi-Medium', fontSize: 18, lineHeight: 26, color: text },
    html: {
      h1: { fontSize: 26, bold: true },
      h2: { fontSize: 22, bold: true },
      h3: { fontSize: 19, bold: true },
      a: { color: text, textDecorationLine: 'underline' },
      ol: { markerColor: textMuted, gapWidth: 12 },
      ul: { bulletColor: textMuted, gapWidth: 12 },
    },
  } as const;
}
