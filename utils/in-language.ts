export function inLanguage<Tool>(make: (language: string) => Tool) {
  const made = new Map<string, Tool>();
  return (language: string) => {
    const tool = made.get(language) ?? make(language);
    made.set(language, tool);
    return tool;
  };
}

const orders = inLanguage((language) => new Intl.Collator(language));

export const sortByName = <T>(all: T[], language: string, nameOf: (one: T) => string) => {
  const { compare } = orders(language);
  return [...all].sort((one, other) => compare(nameOf(one).trim(), nameOf(other).trim()));
};
