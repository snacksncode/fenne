import { type } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';

export function useNotesStyle() {
  const { onSurface, onSurfaceMuted, accent } = useColors();
  return {
    text: { fontFamily: type.body.fontFamily, fontSize: type.body.fontSize, lineHeight: 26, color: onSurface },
    html: {
      h1: { fontSize: 22, bold: true },
      h2: { fontSize: 20, bold: true },
      h3: { fontSize: 17, bold: true },
      a: { color: accent, textDecorationLine: 'underline' },
      ol: { markerColor: onSurfaceMuted, gapWidth: 17 },
      ul: { bulletColor: onSurfaceMuted, gapWidth: 10 },
    },
  } as const;
}
