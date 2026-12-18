import { afterEach, describe, expect, it } from 'vitest';

import { encodeConfigToShareHash } from '../../core/shareCodec';
import type { GameConfig } from '../../core/types';
import {
  clearShareUrlParams,
  loadInitialConfig,
  saveConfig,
} from '../storage';

function createMockWindow(initialUrl: string) {
  const store = new Map<string, string>();
  let currentUrl = new URL(initialUrl);

  const location = {
    get href() {
      return currentUrl.toString();
    },
    get hash() {
      return currentUrl.hash;
    },
    get search() {
      return currentUrl.search;
    },
  };

  let replaceStateCalls = 0;
  const history = {
    replaceState(_state: unknown, _title: string, nextUrl: string) {
      replaceStateCalls++;
      currentUrl = new URL(nextUrl, currentUrl);
    },
  };

  const localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };

  Object.defineProperty(globalThis, 'window', {
    value: { location, history, localStorage },
    configurable: true,
    writable: true,
  });

  return {
    getUrl: () => currentUrl.toString(),
    getReplaceStateCalls: () => replaceStateCalls,
  };
}

describe('Platform Config Storage & Share URL Lifecycle', () => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'window');
  });

  it('preserves an intentionally empty rewards or participants side on reload', () => {
    createMockWindow('https://ladder.divlook.dev/');

    const emptyRewards: GameConfig = {
      locale: 'en',
      participantsText: 'Alice\nBob\nCara',
      rewardsText: '',
      density: 'dense',
      speed: 'turbo',
      mysteryCurtain: true,
      eventsEnabled: false,
      muted: true,
      seed: 4242,
    };
    saveConfig(emptyRewards);
    const reloadedA = loadInitialConfig();
    expect(reloadedA.fromShareLink).toBe(false);
    expect(reloadedA.config.participantsText).toBe('Alice\nBob\nCara');
    expect(reloadedA.config.rewardsText).toBe('');

    const emptyPlayers: GameConfig = {
      ...emptyRewards,
      participantsText: '',
      rewardsText: 'Gold\nSilver\nBronze',
    };
    saveConfig(emptyPlayers);
    const reloadedB = loadInitialConfig();
    expect(reloadedB.config.participantsText).toBe('');
    expect(reloadedB.config.rewardsText).toBe('Gold\nSilver\nBronze');

    saveConfig({ ...emptyRewards, participantsText: '   ', rewardsText: '' });
    const reloadedEmpty = loadInitialConfig();
    expect(reloadedEmpty.config.participantsText.trim().length).toBeGreaterThan(0);
    expect(reloadedEmpty.config.rewardsText.trim().length).toBeGreaterThan(0);
  });

  it('loads share hash/query over localStorage and clears stale share params cleanly', () => {
    const shared: GameConfig = {
      locale: 'ja',
      participantsText: 'ハルト\nユイ',
      rewardsText: '当たり\nはずれ',
      density: 'sparse',
      speed: 'normal',
      mysteryCurtain: true,
      eventsEnabled: true,
      muted: false,
      seed: 98765,
    };
    const encoded = encodeConfigToShareHash(shared);
    const env = createMockWindow(`https://ladder.divlook.dev/?keep=1&s=${encoded}#s=${encoded}`);

    saveConfig({ ...shared, participantsText: 'Saved\nUser', seed: 11111 });

    const loaded = loadInitialConfig();
    expect(loaded.fromShareLink).toBe(true);
    expect(loaded.config.participantsText).toBe('ハルト\nユイ');
    expect(loaded.config.seed).toBe(98765);
    expect(env.getReplaceStateCalls()).toBe(0);

    clearShareUrlParams();
    expect(env.getReplaceStateCalls()).toBe(1);
    expect(env.getUrl()).toBe('https://ladder.divlook.dev/?keep=1');

    // Calling again when no share param exists is a no-op.
    clearShareUrlParams();
    expect(env.getReplaceStateCalls()).toBe(1);

    // Subsequent reload now reads localStorage instead of stale share URL.
    const reloadedAfterClear = loadInitialConfig();
    expect(reloadedAfterClear.fromShareLink).toBe(false);
    expect(reloadedAfterClear.config.participantsText).toBe('Saved\nUser');
    expect(reloadedAfterClear.config.seed).toBe(11111);
  });
});
