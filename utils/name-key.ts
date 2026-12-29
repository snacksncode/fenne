import deburr from 'lodash/deburr';

export const nameKey = (name: string) => deburr(name).toLowerCase().trim().replace(/\s+/g, ' ');

export const wordsOf = (key: string) => key.split(/[\s,()/-]+/).filter(Boolean);
