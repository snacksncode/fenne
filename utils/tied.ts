export const tied = (text: string) => text.replace(/(^|[\s ])(\p{L})\s+/gu, '$1$2 ');
