import { openBrowserAsync } from 'expo-web-browser';
import { View } from 'react-native';
import { EnrichedText } from 'react-native-enriched-html';
import { CELL_RADIUS, INSET } from '@/components/native/section';
import { useNotesStyle } from '@/components/recipes/use-notes-style';
import { createStyles } from '@/hooks/use-styles';

/** How to make it, on a card. Links open. */
export function Notes({ children }: { children: string }) {
  const styles = useStyles();
  const { text, html } = useNotesStyle();
  return (
    <View style={styles.card}>
      <EnrichedText
        useHtmlNormalizer
        selectable
        style={text}
        htmlStyle={html}
        onLinkPress={({ url }) => void openBrowserAsync(url)}
      >
        {children}
      </EnrichedText>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  card: {
    marginHorizontal: INSET,
    paddingHorizontal: INSET,
    paddingVertical: 16,
    borderRadius: CELL_RADIUS,
    borderCurve: 'continuous',
    backgroundColor: colors.cell,
  },
}));
