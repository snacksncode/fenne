import { type } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';

/** Close to how the steps look when they are read. */
export function useNotesStyle() {
  const { label, labelMuted, tint } = useColors();
  return {
    text: { fontFamily: type.body.fontFamily, fontSize: type.body.fontSize, lineHeight: 26, color: label },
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
