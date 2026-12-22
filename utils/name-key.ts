import deburr from 'lodash/deburr';

/** How names are compared: small letters without accents, so "Mąslo" and "MASLO" are the same. The server does it the same way. */
export const nameKey = (name: string) => deburr(name).toLowerCase().trim().replace(/\s+/g, ' ');
