/// <reference types="jest" />
import { importSource, takeLink } from './import-source';

const LINK = 'https://example.com/leczo?a=1';

it.each([
  ['a link', ` ${LINK}\n`, { url: LINK }],
  ['a link without its beginning', 'www.example.com/leczo', { url: 'https://www.example.com/leczo' }],
  ['a link with the words an app adds', `Zobacz ten przepis!\n${LINK}`, { url: LINK }],
  ['a recipe', 'Leczo\n4 papryki\nPodsmaż paprykę.', { text: 'Leczo\n4 papryki\nPodsmaż paprykę.' }],
  ['a recipe with a link in it', `Leczo\n4 papryki\n${LINK}`, { text: `Leczo\n4 papryki\n${LINK}` }],
  ['a name alone', 'Leczo', { text: 'Leczo' }],
  ['amounts that look like an address', '1/2 papryki', { text: '1/2 papryki' }],
  ['nothing', ' \n', null],
])('reads %s', (_, text, source) => expect(importSource(text)).toEqual(source));

it.each([
  ['a link in words', `Zobacz ten przepis!\n${LINK}`, { text: 'Zobacz ten przepis!', link: LINK }],
  ['a link without its beginning', 'www.example.com/leczo', { text: '', link: 'https://www.example.com/leczo' }],
  ['no link', '1/2 papryki, ok. 0.5/1 kg', { text: '1/2 papryki, ok. 0.5/1 kg' }],
])('takes %s out of a text', (_, text, taken) => expect(takeLink(text)).toEqual(taken));
