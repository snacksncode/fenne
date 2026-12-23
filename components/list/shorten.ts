/** A name inside a sentence. A very long one would push away what stands under it. */
export const shorten = (name: string) => (name.length > 40 ? `${name.slice(0, 39).trim()}…` : name);
