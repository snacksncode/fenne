export function rememberLast<Args extends unknown[], Result>(make: (...args: Args) => Result) {
  let last: { args: Args; result: Result } | undefined;
  return (...args: Args): Result => {
    if (last?.args.length !== args.length || args.some((arg, index) => !Object.is(arg, last!.args[index]))) last = { args, result: make(...args) };
    return last!.result;
  };
}
