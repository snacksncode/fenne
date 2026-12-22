import type { ComponentProps } from 'react';
import { matchingParts } from '@/components/recipes/search';
import { Text } from '@/components/ui/text';
import { createStyles } from '@/hooks/use-styles';

type Props = Omit<ComponentProps<typeof Text>, 'children'> & { query: string; children: string };

/** A found text with what was typed standing out. */
export function Highlighted({ query, children, ...props }: Props) {
  const styles = useStyles();
  return (
    <Text {...props}>
      {matchingParts(children, query).map(({ text, isMatch }, index) =>
        isMatch ? (
          <Text key={index} {...props} color="text" style={[props.style, styles.match]}>
            {text}
          </Text>
        ) : (
          text
        )
      )}
    </Text>
  );
}

const useStyles = createStyles((colors) => ({
  match: { backgroundColor: colors.track },
}));
