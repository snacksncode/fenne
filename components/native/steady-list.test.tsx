/// <reference types="jest" />
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { SteadyList } from './steady-list';

const ROW = 50;
const TOP = -100;
const mockScroll = jest.fn();
let mockRows: string[] = [];
let mockProps: any;

jest.mock('@shopify/flash-list', () => {
  const { useImperativeHandle, useLayoutEffect } = jest.requireActual('react');
  return {
    FlashList: ({ ref, ...props }: any) => {
      mockProps = props;
      mockRows = props.data;
      useImperativeHandle(ref, () => ({
        getFirstItemOffset: () => 0,
        getLayout: (index: number) => (index < mockRows.length ? { y: index * 50 } : undefined),
        scrollToOffset: ({ offset }: { offset: number }) => mockScroll(offset),
      }));
      useLayoutEffect(() => props.onCommitLayoutEffect());
      return null;
    },
  };
});

const scroll = { ref: () => {}, onScroll: () => {} } as never;
const element = (data: string[], resetKey = 0) => (
  <SteadyList scroll={scroll} top={TOP} data={data} resetKey={resetKey} keyExtractor={(row) => row} renderItem={() => null} />
);
let screen: ReactTestRenderer;
const show = (data: string[], resetKey?: number) => act(() => screen.update(element(data, resetKey)));
const moveTo = (y: number) => act(() => mockProps.onScroll({ nativeEvent: { contentOffset: { y } } }));

const rows = ['a', 'b', 'c', 'd', 'e', 'f'];
beforeEach(() => {
  act(() => {
    screen = create(element(rows));
  });
  mockScroll.mockClear();
});
afterEach(() => act(() => screen.unmount()));

it('stays at the very top, so that a new row above can be seen', () => {
  show(['new', ...rows]);
  expect(mockScroll).not.toHaveBeenCalled();
});

it('does not move what is being read', () => {
  // Under the bar "a" and "b" are hidden and "c" is the first one to be seen.
  moveTo(TOP + 2 * ROW);
  show(['a', 'b', 'new', 'c', 'd', 'e', 'f']);
  expect(mockScroll).toHaveBeenLastCalledWith(TOP + 3 * ROW);
  show(['b', 'new', 'c', 'd', 'e', 'f']);
  expect(mockScroll).toHaveBeenLastCalledWith(TOP + 2 * ROW);
});

it('goes to the top when what was bought is cleared', () => {
  moveTo(TOP + 2 * ROW);
  show(['c']);
  expect(mockScroll).toHaveBeenLastCalledWith(TOP);
});

it('goes to the top after the shopping', () => {
  moveTo(TOP + 2 * ROW);
  show(rows, 1);
  expect(mockScroll).toHaveBeenLastCalledWith(TOP);
});
