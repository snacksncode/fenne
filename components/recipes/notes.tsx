import { openBrowserAsync } from 'expo-web-browser';
import { EnrichedText } from 'react-native-enriched-html';
import { useNotesStyle } from '@/components/recipes/use-notes-style';

/** How to make it, with links that open. */
export function Notes({ children }: { children: string }) {
  const { text, html } = useNotesStyle();
  return (
    <EnrichedText
      useHtmlNormalizer
      selectable
      style={text}
      htmlStyle={html}
      onLinkPress={({ url }) => void openBrowserAsync(url)}
    >
      {children}
    </EnrichedText>
  );
}
