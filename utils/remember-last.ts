/**
 * The same answer for the same arguments, also in another component. For what takes long to make and is needed on many
 * screens: `useMemo` would make it again on each of them.
 */
export function rememberLast<Args extends unknown[], Result>(make: (...args: Args) => Result) {
  let last: { args: Args; result: Result } | undefined;
  return (...args: Args): Result => {
    if (last?.args.length !== args.length || args.some((arg, index) => !Object.is(arg, last!.args[index]))) last = { args, result: make(...args) };
    return last!.result;
  };
}
