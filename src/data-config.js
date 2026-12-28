export const variants2standard = {
  cn: ['STCharacters', 'STPhrases', 'TaiwanQualityCN'],
  hk: ['HKVariantsRev', 'HKVariantsRevPhrases'],
  tw: ['TWVariantsRev', 'TWVariantsRevPhrases'],
  tw2: ['TWVariantsRev', 'TWPhrasesCustomRev', 'TW2TaiRev'],
  tw2g: ['TWVariantsRev', 'TWPhrasesCustomRev', 'TW2TaiRev'], // 用詞與 tw2 相同，都寫「軟體、程式碼」
  twp: ['TWVariantsRev', 'TWVariantsRevPhrases', 'TWPhrasesRev', 'TaiwanQualityTWPRev'],
  jp: ['JPVariantsRev', 'JPShinjitaiCharacters', 'JPShinjitaiPhrases'],
};

export const standard2variants = {
  cn: ['TSCharacters', 'TSPhrases', 'TaiwanQualityToCN'],
  hk: ['HKVariants'],
  tw: ['TWVariants', 'TaiwanQualityTW'],
  tw2: ['TWVariants', 'TWPhrasesCustom', 'TW2Tai', 'TaiwanQualityTW2'],
  tw2g: ['TWVariants', 'TWPhrasesCustom', 'TW2Tai', 'TaiwanQualityTW2', 'TaiwanQualityTW2G'], // 一般文件：後面的詞條蓋過 tw2
  twp: ['TWVariants', 'TWPhrasesIT', 'TWPhrasesName', 'TWPhrasesOther', 'TaiwanQualityTWP'],
  jp: ['JPVariants'],
};

export const presets = [
  {
    filename: 'full',
    from: Object.keys(variants2standard),
    to: Object.keys(standard2variants)
  },
  {
    filename: 'cn2t',
    from: ['cn'],
    to: ['hk', 'tw', 'tw2', 'tw2g', 'twp', 'jp']
  },
  {
    filename: 't2cn',
    from: ['hk', 'tw', 'tw2', 'tw2g', 'twp', 'jp'],
    to: ['cn']
  }
];
