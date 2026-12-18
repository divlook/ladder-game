import { generateRandomSeed } from '../core/ladder';
import {
  decodeConfigFromShareHash,
  encodeConfigToShareHash,
  isSupportedLocale,
  normalizeDensity,
  normalizeSeed,
} from '../core/shareCodec';
import type { GameConfig, Locale, RaceSpeed } from '../core/types';
import { detectBrowserLocale, getDict } from '../i18n';

const STORAGE_KEY = 'neon-ladder-game:v2:config';

function normalizeSpeed(value: unknown): RaceSpeed {
  return value === 'dramatic' || value === 'turbo' ? value : 'normal';
}

function createDefaultConfig(locale: Locale = detectBrowserLocale()): GameConfig {
  const first = getDict(locale).presets[0]!;
  return {
    locale,
    participantsText: first.participants,
    rewardsText: first.rewards,
    density: first.density ?? 'normal',
    speed: 'normal',
    mysteryCurtain: first.mysteryCurtain ?? false,
    eventsEnabled: true,
    muted: false,
    seed: generateRandomSeed(),
  };
}

export function buildShareUrl(config: GameConfig): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = `s=${encodeConfigToShareHash(config)}`;
  return url.toString();
}

export function clearShareUrlParams(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    const hasHashShare = url.hash.startsWith('#s=');
    const hasQueryShare = url.searchParams.has('s');
    if (!hasHashShare && !hasQueryShare) return;
    if (hasHashShare) url.hash = '';
    if (hasQueryShare) url.searchParams.delete('s');
    window.history.replaceState(null, '', url.toString());
  } catch {
    // Restricted browser history environments may reject replaceState.
  }
}

export function loadInitialConfig(): { config: GameConfig; fromShareLink: boolean } {
  const detectedLocale = detectBrowserLocale();

  if (typeof window !== 'undefined') {
    const rawShare = window.location.hash.startsWith('#s=')
      ? window.location.hash.slice(3)
      : new URLSearchParams(window.location.search).get('s');

    if (rawShare) {
      const decoded = decodeConfigFromShareHash(rawShare);
      if (decoded) {
        const shareLocale = decoded.locale ?? detectedLocale;
        return {
          config: { ...createDefaultConfig(shareLocale), ...decoded },
          fromShareLink: true,
        };
      }
    }

    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<GameConfig>;
        const savedLocale = isSupportedLocale(parsed.locale)
          ? parsed.locale
          : detectedLocale;
        const base = createDefaultConfig(savedLocale);
        const savedP =
          typeof parsed.participantsText === 'string' ? parsed.participantsText : '';
        const savedR =
          typeof parsed.rewardsText === 'string' ? parsed.rewardsText : '';
        const hasAnySavedRoster = Boolean(savedP.trim() || savedR.trim());
        return {
          config: {
            ...base,
            locale: savedLocale,
            participantsText: hasAnySavedRoster ? savedP : base.participantsText,
            rewardsText: hasAnySavedRoster ? savedR : base.rewardsText,
            density: normalizeDensity(parsed.density),
            speed: normalizeSpeed(parsed.speed),
            mysteryCurtain: Boolean(parsed.mysteryCurtain),
            eventsEnabled: parsed.eventsEnabled !== false,
            muted: Boolean(parsed.muted),
            seed: normalizeSeed(parsed.seed),
          },
          fromShareLink: false,
        };
      }
    } catch {
      // Private browsing / restricted storage quota may block localStorage access.
    }
  }

  return { config: createDefaultConfig(detectedLocale), fromShareLink: false };
}

export function saveConfig(config: GameConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Private browsing / restricted storage quota may block localStorage access.
  }
}
