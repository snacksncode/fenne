import { fitPills } from '@/utils/fit-pills';

test('keeps the usual space when everything fits', () => {
  expect(fitPills([60, 60, 60], 400)).toEqual({ padding: 14, gap: 8 });
});

test('takes a little space away so that the last one does not touch the edge', () => {
  // With 14 the row would end 13 points too far.
  expect(fitPills([67, 47, 51, 68], 396)).toEqual({ padding: 12, gap: 8 });
});

test('shows a clear piece of the next one or nothing of it', () => {
  const words = [15, 8, 37, 57, 66, 40];
  const width = 382;
  const { padding, gap } = fitPills(words, width);
  const starts = words.map((_, index) =>
    words.slice(0, index).reduce((start, word) => start + word + 2 * padding + gap, 20)
  );
  const cut = starts.findIndex((start, index) => start + words[index] + 2 * padding > width);
  const seen = width - starts[cut];
  expect(seen <= 0 || seen >= 16).toBe(true);
});
