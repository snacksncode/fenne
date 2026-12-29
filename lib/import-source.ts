export const MAX_IMPORT = 50_000;

const LINK = /https?:\/\/\S+/i;
const BARE_LINK = /^(?:[\p{L}\d-]+\.)+\p{L}{2,}\/\S*$/u;

export function importSource(text: string): { url: string } | { text: string } | null {
  const written = text.trim();
  if (!written) return null;
  if (BARE_LINK.test(written)) return { url: `https://${written}` };
  const link = written.match(LINK)?.[0];
  return link && written.split('\n').filter((line) => line.trim()).length <= 2 ? { url: link } : { text: written };
}

export function takeLink(text: string): { text: string; link?: string } {
  const found = text.match(/https?:\/\/\S+|(?:[\p{L}\d-]+\.)+\p{L}{2,}\/\S*/iu)?.[0];
  if (!found) return { text };
  return { text: text.replace(found, '').trim(), link: /^https?:/i.test(found) ? found : `https://${found}` };
}
