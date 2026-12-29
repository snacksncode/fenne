const fs = require('fs');
const path = require('path');

function filesOf(barrel) {
  const files = new Map();
  for (const [, names, file] of fs.readFileSync(barrel, 'utf8').matchAll(/export \{([^}]*)\} from '([^']+)'/g)) {
    for (const [, name] of names.matchAll(/default as (\w+)/g)) files.set(name, path.join(path.dirname(barrel), file));
  }
  return files;
}
const icons = filesOf(path.join(path.dirname(require.resolve('lucide-react-native')), '../esm/lucide-react-native.mjs'));

const fileOf = {
  'lucide-react-native': (name, folder) => icons.has(name) && path.relative(folder, icons.get(name)).split(path.sep).join('/'),
  'date-fns': (name) => `date-fns/${name}`,
};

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
  const isTest = api.env('test');
  return { presets: ['babel-preset-expo'], plugins: isTest ? [] : [onlyWhatIsUsed] };
};
