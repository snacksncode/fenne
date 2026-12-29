/// <reference types="jest" />
import { execFileSync } from 'node:child_process';

type Broken = { rule: string; file: string; code: string; good: string };

const broken: Broken[] = [
  { rule: 'fenne/comment-needs-link', file: 'lib/one.ts', code: '// The larger one.\nexport const one = 1;', good: '// Until it is fixed there:\n// https://github.com/expo/expo/issues/1\nexport const one = 1;' },
  { rule: 'fenne/comment-needs-link', file: 'components/ui/one.test.tsx', code: 'export const one = <a>{/* The larger one. */}</a>;', good: '/// <reference types="jest" />\nexport const one = <a />;' },
  { rule: 'fenne/comment-needs-link', file: 'lib/one.ts', code: 'export const script = `\n  // The larger one.\n  go();\n`;', good: 'export const script = `\n  go("https://fenne.app");\n`;' },
  { rule: 'fenne/motion-in-constants', file: 'components/ui/one.tsx', code: 'export const quick = { duration: 200 };', good: 'export const none = { duration: 0 };' },
  { rule: 'fenne/motion-in-constants', file: 'components/ui/one.tsx', code: 'export const slow = (isStill: boolean) => ({ transitionDuration: isStill ? 0 : 240 });', good: 'export const slow = (isStill: boolean, time: number) => ({ transitionDuration: isStill ? 0 : time });' },
  { rule: 'fenne/motion-in-constants', file: 'components/ui/one.tsx', code: "import { FadeIn } from 'react-native-reanimated';\nexport const late = FadeIn.delay(100);", good: "import { FadeIn } from 'react-native-reanimated';\nexport const late = (wait: number) => FadeIn.delay(wait);" },
  { rule: 'fenne/moving-view', file: 'components/ui/one.tsx', code: "import Animated from 'react-native-reanimated';\nimport { appear } from '@/constants/motion';\nexport const One = () => <Animated.View entering={appear} />;", good: "import { MovingView } from '@/components/native/moving-view';\nimport { appear } from '@/constants/motion';\nexport const One = () => <MovingView entering={appear} />;" },
  { rule: 'fenne/colors-in-constants', file: 'components/ui/one.tsx', code: "export const style = { backgroundColor: '#fff' };", good: "export const style = { backgroundColor: 'transparent' };" },
  { rule: 'fenne/colors-in-constants', file: 'components/ui/one.tsx', code: 'export const style = { shadowOpacity: 0.2 };', good: 'export const style = { elevation: 0 };' },
  { rule: 'fenne/one-door', file: 'components/ui/one.tsx', code: "import { router } from 'expo-router';\nexport const back = () => router.back();", good: "import { useLocalSearchParams } from 'expo-router';\nexport const useId = () => useLocalSearchParams();" },
  { rule: 'fenne/one-door', file: 'components/ui/one.tsx', code: "import { Alert } from 'react-native';\nexport const say = () => Alert.alert('');", good: "import { View } from 'react-native';\nexport const One = () => <View />;" },
  { rule: 'fenne/one-door', file: 'data/one.ts', code: "import { addDays } from 'date-fns';\nexport const next = (day: Date) => addDays(day, 1);", good: "export { shiftDay } from '@/date-tools';" },
  { rule: 'no-restricted-imports', file: 'lib/one.ts', code: "export { Text } from '@/components/native/text';", good: "export { appear } from '@/constants/motion';" },
  { rule: 'react-hooks/todo', file: 'hooks/use-one.ts', code: "import { useState } from 'react';\nexport function useOne(send: () => void) {\n  const [one, setOne] = useState(0);\n  const run = () => {\n    try {\n      send();\n    } finally {\n      setOne(one + 1);\n    }\n  };\n  return run;\n}", good: "import { useState } from 'react';\nexport const useOne = () => useState(0)[0];" },
];

const lintAll = `
  const { ESLint } = require('eslint');
  const cases = JSON.parse(process.argv[1]);
  const eslint = new ESLint();
  const rulesOf = async (code, filePath) => (await eslint.lintText(code + '\\n', { filePath }))[0].messages.map(({ ruleId, message }) => ruleId ?? message);
  Promise.all(cases.map(async ({ file, code, good }) => [await rulesOf(code, file), await rulesOf(good, file)])).then((found) => console.log(JSON.stringify(found)));
`;

test('every rule of this project catches its mistake and nothing else', () => {
  const found: [string[], string[]][] = JSON.parse(execFileSync('node', ['-e', lintAll, JSON.stringify(broken)], { encoding: 'utf8' }));
  expect(found).toEqual(broken.map(({ rule }) => [[rule], []]));
}, 60_000);
