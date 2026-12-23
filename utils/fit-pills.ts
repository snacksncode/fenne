import { MARGIN } from '@/constants/design';

/** The widest first. */
const CHOICES = [8, 6, 10, 12].flatMap((gap) => [14, 13, 12].map((padding) => ({ padding, gap })));
/** Less of a pill than this looks like a mistake, and more says that the row moves. */
const PEEK = 16;

/**
 * The space inside and between pills with words of these widths, with which the row ends cleanly on the screen: all of
 * them fit, or the last one in sight is clearly cut, or the next one cannot be seen at all.
 */
export function fitPills(words: number[], width: number) {
  const endsWell = ({ padding, gap }: (typeof CHOICES)[number]) => {
    let start = MARGIN;
    for (const word of words) {
      const end = start + word + 2 * padding;
      if (end > width - MARGIN) {
        const [seen, hidden] = [width - start, end - width];
        return seen <= 0 || (seen >= PEEK && hidden >= PEEK);
      }
      start = end + gap;
    }
    return true;
  };
  return CHOICES.find(endsWell) ?? CHOICES[0];
}
