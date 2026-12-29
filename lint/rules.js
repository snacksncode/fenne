const DIRECTIVE = /^\s*(eslint-|@ts-expect-error|@jest-environment|\/\s*<reference)/;

const groupsOf = (comments) =>
  comments.reduce((groups, comment) => {
    const last = groups.at(-1)?.at(-1);
    const isNext = last?.type === 'Line' && comment.type === 'Line' && comment.loc.start.line === last.loc.end.line + 1;
    if (isNext) groups.at(-1).push(comment);
    else groups.push([comment]);
    return groups;
  }, []);

const NEEDS_LINK = 'Say it with a name, a type or a test. A comment stays only with a link to a problem outside of this code.';
const WRITTEN_IN_TEXT = /^\s*(\/\/|\/\*+)\s(?!.*https?:\/\/\S)/m;

const commentNeedsLink = {
  create: (context) => ({
    Program() {
      const comments = context.sourceCode.getAllComments().filter(({ value }) => !DIRECTIVE.test(value));
      for (const group of groupsOf(comments)) {
        if (group.some(({ value }) => /https?:\/\/\S/.test(value))) continue;
        context.report({
          loc: { start: group[0].loc.start, end: group.at(-1).loc.end },
          message: NEEDS_LINK,
        });
      }
    },
    TemplateElement(node) {
      if (WRITTEN_IN_TEXT.test(node.value.raw)) context.report({ node, message: NEEDS_LINK });
    },
  }),
};

const MOTION = /^(duration|damping|dampingRatio|stiffness|mass)$/;
const CSS_MOTION = /^(transition|animation)(Duration|Delay)$/;
const isNumber = (node) => node?.type === 'Literal' && typeof node.value === 'number' && node.value !== 0;
const hasNumber = (node) =>
  isNumber(node) ||
  (node?.type === 'ConditionalExpression' && (hasNumber(node.consequent) || hasNumber(node.alternate)));

const motionInConstants = {
  create(context) {
    const report = (node) => context.report({ node, message: 'Name this motion in constants/motion.ts, or use one that is there.' });
    return {
      Property({ key, value }) {
        if (MOTION.test(key.name) && isNumber(value)) report(value);
        if (CSS_MOTION.test(key.name) && hasNumber(value)) report(value);
      },
      CallExpression({ callee, arguments: [first] }) {
        if (callee.name === 'withDelay' && isNumber(first)) report(first);
        if (callee.type === 'MemberExpression' && /^(duration|delay)$/.test(callee.property.name) && isNumber(first)) report(first);
      },
    };
  },
};

const movingView = {
  create: (context) => ({
    JSXAttribute(node) {
      if (node.name.name === 'skipEntering') {
        context.report({ node, message: 'It does nothing in Reanimated 4.7. Use Still from components/native/moving-view.' });
      }
      if (!/^(entering|exiting|layout)$/.test(node.name.name)) return;
      if (node.parent.name.type !== 'JSXMemberExpression' || node.parent.name.object.name !== 'Animated') return;
      context.report({ node, message: 'Use MovingView, or FloatingView for what floats over a screen, from components/native/moving-view.' });
    },
  }),
};

const COLOR = /^\s*(#[\da-f]{3,8}|(rgb|hsl)a?\(.*)\s*$/i;
const SHADOW = /^(shadow(Color|Offset|Opacity|Radius)|boxShadow|elevation|textShadow\w*)$/;

const colorsInConstants = {
  create(context) {
    const checkColor = (node, text) => {
      if (COLOR.test(text)) context.report({ node, message: 'Add this color by its role to constants/colors.ts and take it from useColors().' });
    };
    const checkShadow = (node, name, value) => {
      if (SHADOW.test(name) && value?.value !== 0) context.report({ node, message: 'Nothing has a shadow. A thin line holds it: useCard().' });
    };
    return {
      Literal: (node) => typeof node.value === 'string' && checkColor(node, node.value),
      TemplateLiteral: (node) => checkColor(node, context.sourceCode.getText(node).slice(1, -1)),
      Property: (node) => checkShadow(node, node.key.name, node.value),
      JSXAttribute: (node) => checkShadow(node, node.name.name, node.value?.expression ?? node.value),
    };
  },
};

const DOORS = [
  { from: /^expo-router$/, names: ['router', 'useRouter'], files: ['lib/navigation.ts'], use: 'go, goToTab or backToTab from lib/navigation.ts' },
  { from: /^react-native$/, names: ['Alert'], files: [], use: 'ask from lib/ask.ts' },
  { from: /^react-native$/, names: ['useColorScheme'], files: ['hooks/use-styles.ts', 'app/_layout.tsx'], use: 'useColors or createStyles from hooks/use-styles.ts' },
  { from: /^expo-haptics$/, files: ['lib/haptics.ts'], use: 'haptics from lib/haptics.ts' },
  { from: /^date-fns(\/|$)/, files: ['date-tools.ts'], use: 'date-tools.ts, and add there what is missing' },
];

const oneDoor = {
  create: (context) => ({
    ImportDeclaration(node) {
      const file = context.filename.replaceAll('\\', '/');
      for (const { from, names, files, use } of DOORS) {
        if (!from.test(node.source.value) || files.some((one) => file.endsWith(`/${one}`))) continue;
        for (const taken of names ? node.specifiers.filter(({ imported }) => names.includes(imported?.name)) : [node]) {
          context.report({ node: taken, message: `Use ${use}.` });
        }
      }
    },
  }),
};

module.exports = {
  rules: {
    'comment-needs-link': commentNeedsLink,
    'motion-in-constants': motionInConstants,
    'moving-view': movingView,
    'colors-in-constants': colorsInConstants,
    'one-door': oneDoor,
  },
};
