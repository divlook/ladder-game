import { LOCALE_CODES } from '../core/constants';
import type { Locale } from '../core/types';
import { EN } from './locales/en';
import { JA } from './locales/ja';
import { KO } from './locales/ko';
import { ZH } from './locales/zh';
import type { TranslationDict } from './types';

export type { TranslationDict };

const LOCALE_META: Record<Locale, { short: string; nativeName: string }> = {
  ko: { short: 'KO', nativeName: '한국어' },
  en: { short: 'EN', nativeName: 'English' },
  ja: { short: 'JA', nativeName: '日本語' },
  zh: { short: 'ZH', nativeName: '中文' },
};

export const SUPPORTED_LOCALES: readonly { code: Locale; short: string; nativeName: string }[] =
  LOCALE_CODES.map((code) => ({ code, ...LOCALE_META[code] }));

const DICTIONARIES: Record<Locale, TranslationDict> = { ko: KO, en: EN, ja: JA, zh: ZH };

export function detectBrowserLocale(): Locale {
  if (typeof navigator === 'undefined') return 'ko';
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const raw of langs) {
    const code = raw.toLowerCase();
    const match = LOCALE_CODES.find((loc) => code.startsWith(loc));
    if (match) return match;
  }
  return 'en';
}

export function getDict(locale: Locale): TranslationDict {
  return DICTIONARIES[locale];
}

export function findMatchingPresetId(
  participantsText: string,
  rewardsText: string,
): string | null {
  const normP = participantsText.trim();
  const normR = rewardsText.trim();
  for (const dict of Object.values(DICTIONARIES)) {
    for (const preset of dict.presets) {
      if (preset.participants.trim() === normP && preset.rewards.trim() === normR) {
        return preset.id;
      }
    }
  }
  return null;
}
