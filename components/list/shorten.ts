export const shorten = (name: string) => (name.length > 40 ? `${name.slice(0, 39).trim()}…` : name);
