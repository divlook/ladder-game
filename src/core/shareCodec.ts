import { LOCALE_CODES } from './constants';
import { generateRandomSeed } from './ladder';
import type { GameConfig, LadderDensity, Locale } from './types';

export function isSupportedLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALE_CODES as readonly string[]).includes(value);
}

export function normalizeDensity(value: unknown): LadderDensity {
  return value === 'sparse' || value === 'dense' ? value : 'normal';
}

export function normalizeSeed(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1
    ? Math.floor(value)
    : generateRandomSeed();
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

interface SharedPayload {
  p: string;
  r: string;
  d?: LadderDensity;
  s?: number;
  m?: 0 | 1;
  e?: 0 | 1;
  l?: Locale;
}

export function encodeConfigToShareHash(config: GameConfig): string {
  const payload: SharedPayload = {
    p: config.participantsText,
    r: config.rewardsText,
    d: config.density,
    s: config.seed,
    m: config.mysteryCurtain ? 1 : 0,
    e: config.eventsEnabled ? 1 : 0,
    l: config.locale,
  };
  return toBase64Url(JSON.stringify(payload));
}

export function decodeConfigFromShareHash(
  hashOrParam: string,
): Partial<GameConfig> | null {
  try {
    const clean = hashOrParam.replace(/^#?s=/, '').trim();
    if (!clean) return null;
    const parsed = JSON.parse(fromBase64Url(clean)) as Partial<SharedPayload>;
    if (typeof parsed.p !== 'string' || typeof parsed.r !== 'string') {
      return null;
    }

    const decoded: Partial<GameConfig> = {
      participantsText: parsed.p,
      rewardsText: parsed.r,
      density: normalizeDensity(parsed.d),
      seed: normalizeSeed(parsed.s),
      mysteryCurtain: parsed.m === 1,
      eventsEnabled: parsed.e !== 0,
    };
    if (isSupportedLocale(parsed.l)) {
      decoded.locale = parsed.l;
    }
    return decoded;
  } catch {
    return null;
  }
}
