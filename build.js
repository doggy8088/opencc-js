import fs from 'fs';
import { variants2standard, standard2variants, presets } from './src/data-config.js';
import { fileURLToPath } from 'url';
import TWPhrasesCustom from './src/custom/TWPhrasesCustom.js';
import { cn, toCn, tw, tw2, tw2g, twp, twpRev } from './src/custom/TaiwanQuality.js';
import baseCorrections from './src/custom/BaseCorrections.js';
import { buildTw2Tai } from './tools/gen-tw2-tai.mjs';

function getAbsPath(relativePath) {
  return fileURLToPath(new URL(relativePath, import.meta.url));
}

const fileContentCache = {};

const tw2Tai = buildTw2Tai();

// 反向詞庫由正向對調產生，有兩種例外：
// 「並發表」是一般寫法，不可反查成「併發布」；來源是簡體字的詞條（竞品、开发）反查後要維持正體，否則 tw2→t 會輸出簡體字。
function reversePhrases(phrases) {
  return phrases
    .filter(([from]) => from !== '併發布')
    .map(([from, to]) => [to, /[竞开应]/.test(from) ? to : from]);
}

const customDicts = {
  TaiwanQualityCN: cn,
  TaiwanQualityTW: tw,
  TaiwanQualityTW2: tw2,
  TaiwanQualityTW2G: tw2g,
  TaiwanQualityTWP: twp,
  TaiwanQualityTWPRev: twpRev,
  TaiwanQualityToCN: toCn,
  TWPhrasesCustom,
  TWPhrasesCustomRev: reversePhrases(TWPhrasesCustom),
  // 正向與反向分開產生，不能用對調（見 tools/gen-tw2-tai.mjs）
  TW2Tai: tw2Tai.forward,
  TW2TaiRev: tw2Tai.reverse,
};

// 套用 BaseCorrections：改掉、移除或補上詞條。詞條已經不需要修正時直接報錯，避免清單過期。
function correct(entries, corrections = []) {
  const dict = new Map(entries);
  for (const [k, v] of corrections) {
    if ((dict.get(k) ?? null) === v) {
      throw new Error(`BaseCorrections 的「${k}」已經與 opencc-data 相同`);
    }
    if (v === null) dict.delete(k);
    else dict.set(k, v);
  }
  return [...dict];
}

function loadFile(fileName) {
  if (!fileContentCache[fileName]) {
    if (customDicts[fileName]) {
      fileContentCache[fileName] = customDicts[fileName];
      const outputFile = getAbsPath(`./dist/esm-lib/dict/${fileName}.js`);
      const outputCode = `export default ${JSON.stringify(fileContentCache[fileName], null, 2)};\n`;
      fs.writeFileSync(outputFile, outputCode);
    } else {
      const entries = fs
        .readFileSync(`node_modules/opencc-data/data/${fileName}.txt`, {
          encoding: 'utf-8'
        })
        .trimEnd()
        .split('\n')
        .map((line) => {
          const [k, vs] = line.split('\t');
          const v = vs.split(' ')[0]; // only select the first candidate, the subsequent candidates are ignored
          return [k, v];
        });
      fileContentCache[fileName] = correct(entries, baseCorrections[fileName])
        .filter(([k, v]) => k !== v || k.length > 1) // remove “char => the same char” convertions to reduce file size
        .map(([k, v]) => k + ' ' + v)
        .join('|');
      const outputFile = getAbsPath(`./dist/esm-lib/dict/${fileName}.js`);
      const outputCode = `export default "${fileContentCache[fileName]}";\n`;
      fs.writeFileSync(outputFile, outputCode);
    }
  }
  return fileContentCache[fileName];
}

function getPresetCode(cfg) {
  const code = { import: [], from: [], to: [] };
  ['from', 'to'].forEach(type => {
    cfg[type].forEach(loc => {
      code.import.push(`import ${type}_${loc} from "../${type}/${loc}.js";`);
      code[type].push(`${loc}: ${type}_${loc}`);
    });
  });
  return `${code.import.join('\n')}

const fromDicts = {
    ${code.from.join(',\n    ')}
};

const toDicts = {
    ${code.to.join(',\n    ')}
};

export {fromDicts as from, toDicts as to};`;
}

// create directories if not exists.
['from', 'to', 'dict', 'preset'].forEach(d => {
  const dirpath = getAbsPath(`./dist/esm-lib/${d}`);
  if (!fs.existsSync(dirpath)) {
    fs.mkdirSync(dirpath, { recursive: true });
  }
});

// update dict/*, from/*, to/*
['from', 'to'].forEach(type => {
  const localeCollection = type === 'from' ? variants2standard : standard2variants;
  for (const locale in localeCollection) {
    const outputFile = getAbsPath(`./dist/esm-lib/${type}/${locale}.js`);
    const outputCode = [];
    localeCollection[locale].forEach(dictName => {
      outputCode.push(`import ${dictName} from '../dict/${dictName}.js';`);
      loadFile(dictName);
    });
    outputCode.push(`\nexport default [${localeCollection[locale].join(', ')}];`);
    fs.writeFileSync(outputFile, outputCode.join('\n'));
  }
});

// update from/index.js to/index.js
['from', 'to'].forEach(type => {
  const localeCollection = type === 'from' ? variants2standard : standard2variants;
  const locales = Object.keys(localeCollection);
  const code = locales.map(loc => `import ${loc} from "./${loc}.js";`);
  code.push('');
  code.push(`export { ${locales.join(', ')} }`);
  fs.writeFileSync(getAbsPath(`./dist/esm-lib/${type}/index.js`), code.join('\n'));
});

// update presets
presets.forEach(o => {
  fs.writeFileSync(
    getAbsPath(`./dist/esm-lib/preset/${o.filename}.js`),
    getPresetCode(o)
  );
});

// copy src/core.js to dist/core.js
fs.copyFileSync('src/main.js', 'dist/esm-lib/core.js');
