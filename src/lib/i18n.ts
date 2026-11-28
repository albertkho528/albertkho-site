export const LANGS = ['en', 'id', 'zh'] as const;
export type Lang = (typeof LANGS)[number];

/** A string in all three languages, or one string used for all of them. */
export type T3 = string | { en: string; id?: string; zh?: string };

export const pick = (value: T3, lang: Lang): string =>
  typeof value === 'string' ? value : value[lang] ?? value.en;

export const LANG_META: Record<Lang, { short: string; long: string; htmlLang: string; ogLocale: string; path: string }> = {
  en: { short: 'EN', long: 'English', htmlLang: 'en', ogLocale: 'en_US', path: '/' },
  id: { short: 'ID', long: 'Indonesia', htmlLang: 'id', ogLocale: 'id_ID', path: '/id/' },
  zh: { short: '中文', long: '中文', htmlLang: 'zh-CN', ogLocale: 'zh_CN', path: '/zh/' },
};
