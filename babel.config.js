const fs = require('fs');
const path = require('path');

/** Where each name of a package lives, read from the file that gives them all: `export { default as A, default as B } from './a.mjs'`. */
function filesOf(barrel) {
  const files = new Map();
  for (const [, names, file] of fs.readFileSync(barrel, 'utf8').matchAll(/export \{([^}]*)\} from '([^']+)'/g)) {
    for (const [, name] of names.matchAll(/default as (\w+)/g)) files.set(name, path.join(path.dirname(barrel), file));
  }
  return files;
}
const icons = filesOf(path.join(path.dirname(require.resolve('lucide-react-native')), '../esm/lucide-react-native.mjs'));

/** The file of one thing from a package, as it is written in a file from `folder`. */
const fileOf = {
  'lucide-react-native': (name, folder) => icons.has(name) && path.relative(folder, icons.get(name)).split(path.sep).join('/'),
  'date-fns': (name) => `date-fns/${name}`,
};

/**
 * `import { Check } from 'lucide-react-native'` takes only the file of that icon. Otherwise the app would carry all 1,700
 * and go through them at every start.
 */
const onlyWhatIsUsed = ({ types: t }) => ({
  visitor: {
    ImportDeclaration(declaration, { filename }) {
      const { source, specifiers, importKind } = declaration.node;
      if (!fileOf[source.value] || importKind === 'type') return;
      const used = specifiers.filter((specifier) => specifier.importKind !== 'type');
      const files = used.map(({ imported }) => fileOf[source.value](imported?.name, path.dirname(filename)));
      if (!files.every(Boolean)) return;
      declaration.replaceWithMultiple(
        used.map(({ imported, local }, index) => {
          const name = source.value === 'date-fns' ? t.importSpecifier(local, imported) : t.importDefaultSpecifier(local);
          return t.importDeclaration([name], t.stringLiteral(files[index]));
        })
      );
    },
  },
});

module.exports = (api) => {
  // Jest cannot read the separate icons, and has nothing to gain from them.
  const isTest = api.env('test');
  return { presets: ['babel-preset-expo'], plugins: isTest ? [] : [onlyWhatIsUsed] };
};
