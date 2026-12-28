import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { ConverterBuilder } from '../dist/esm-lib/core.js';
import * as locale from '../dist/esm-lib/preset/full.js';

const cases = readFileSync(new URL('./taiwan-quality.tsv', import.meta.url), 'utf8')
  .trimEnd().split('\n').map(line => line.split('\t'));
const routes = [...new Set(cases.map(([route]) => route))];

it('covers every Traditional route', () => {
  expect(routes).toEqual(['t', 'tw', 'hk', 'tw2', 'twp', 'tw2g']);
});

for (const to of routes) {
  describe(`Taiwan quality ${to}`, () => {
    const convert = ConverterBuilder(locale)({ from: 'cn', to });
    for (const [route, source, expected] of cases) {
      if (route !== to) continue;
      it(source, () => {
        expect(convert(source)).toBe(expected);
        expect(convert(expected)).toBe(expected);
        if (['tw2', 'twp', 'tw2g'].includes(to)) expect(expected).not.toMatch(/[賬羣]/u);
      });
    }
  });
}

it.each([
  ['tw2', 't', '開發者的開發環境與競品', '開發者的開發環境與競品'],
  ['tw2', 'hk', '開發者的開發環境與競品', '開發者的開發環境與競品'],
  ['twp', 't', '類別範本', '類模板'],
  ['jp', 't', '侠と蝉、反乱を放棄、遥かな猪', '俠と蟬、叛亂を拋棄、遙かな豬'],
])('leaves no Simplified characters from %s to %s', (from, to, source, expected) => {
  expect(ConverterBuilder(locale)({ from, to })(source)).toBe(expected);
});
