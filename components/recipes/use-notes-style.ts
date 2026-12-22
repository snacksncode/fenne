import { useColors } from '@/hooks/use-styles';

/** Notes look the same when they are read and written: the system's text with a little more air for reading. */
export function useNotesStyle() {
  const { label, labelMuted, tint } = useColors();
  return {
    text: { fontSize: 17, lineHeight: 25, color: label },
    html: {
      h1: { fontSize: 22, bold: true },
      h2: { fontSize: 20, bold: true },
      h3: { fontSize: 17, bold: true },
      a: { color: tint, textDecorationLine: 'underline' },
      ol: { markerColor: labelMuted, gapWidth: 10 },
      ul: { bulletColor: labelMuted, gapWidth: 10 },
    },
  } as const;
}
