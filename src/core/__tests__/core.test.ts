import { describe, expect, it } from 'vitest';

import { getParticipantColor } from '../colors';
import { MAX_LANES, RUNG_Y_MAX, RUNG_Y_MIN } from '../constants';
import { generateLadderBoard, sampleRunnerPath } from '../ladder';
import {
  buildBalancedRoster,
  detectTwoColumnPaste,
  isBlankRewardLabel,
  parseBulkItems,
} from '../parser';
import { RaceEngine } from '../raceEngine';
import { formatResultsAsText } from '../results';
import {
  decodeConfigFromShareHash,
  encodeConfigToShareHash,
} from '../shareCodec';
import type {
  GameConfig,
  LadderBoard,
  LadderDensity,
  RaceSignal,
  RosterDefaults,
} from '../types';
import { findMatchingPresetId, getDict, SUPPORTED_LOCALES } from '../../i18n';

const TEST_DEFAULTS: RosterDefaults = {
  participantPrefix: 'Player',
  blankFillLabel: 'Miss',
  prizeFillLabel: 'Win',
};

function traceGhostLegOracle(
  board: LadderBoard,
  startCol: number,
): { endCol: number; turns: number } {
  let col = startCol;
  let turns = 0;
  const sorted = [...board.rungs].sort((a, b) => a.y - b.y || a.col - b.col);
  for (const rung of sorted) {
    if (rung.col === col) {
      col++;
      turns++;
    } else if (rung.col + 1 === col) {
      col--;
      turns++;
    }
  }
  return { endCol: col, turns };
}

describe('Smart Bulk Copy-Paste Parser', () => {
  it('cleans delimiters, quotes, bullets, and numbered prefixes', () => {
    const raw = `
      1. 김철수
      2) "이영희"
      - 박민수, '최지우'
      • 정하늘\t강도윤; 한서준
    `;
    const result = parseBulkItems(raw);
    expect(result.items).toEqual([
      '김철수',
      '이영희',
      '박민수',
      '최지우',
      '정하늘',
      '강도윤',
      '한서준',
    ]);
    expect(result.truncated).toBe(false);
    expect(parseBulkItems('   \n  ')).toEqual({ items: [], truncated: false });
  });

  it('expands multiplier notations without corrupting names ending in x + number', () => {
    const raw = `
      ☕ 커피 x2
      꽝x2
      🍕 피자 (1)
      상품권 * 2
      Coffee×2
      꽝 2개
      はずれ 2個
      咖啡 2个
      Model (999)
      Alex 2
      Snack Box 2
      Max2
      4x4
    `;
    const result = parseBulkItems(raw);
    expect(result.items).toEqual([
      '☕ 커피',
      '☕ 커피',
      '꽝',
      '꽝',
      '🍕 피자',
      '상품권',
      '상품권',
      'Coffee',
      'Coffee',
      '꽝',
      '꽝',
      'はずれ',
      'はずれ',
      '咖啡',
      '咖啡',
      'Model (999)',
      'Alex 2',
      'Snack Box 2',
      'Max2',
      '4x4',
    ]);
    expect(result.truncated).toBe(false);

    const capped = parseBulkItems('꽝 x200');
    expect(capped.items).toHaveLength(MAX_LANES);
    expect(capped.truncated).toBe(true);
  });

  it('detects 2-column spreadsheet paste, strips headers, and rejects invalid shapes', () => {
    expect(detectTwoColumnPaste('이름\t보상\n김철수\t커피')).toEqual({
      isTwoColumn: true,
      left: ['김철수'],
      right: ['커피'],
    });

    expect(detectTwoColumnPaste('名前\t賞品\nハルト\t当たり\nユイ\tはずれ')).toEqual({
      isTwoColumn: true,
      left: ['ハルト', 'ユイ'],
      right: ['当たり', 'はずれ'],
    });

    expect(detectTwoColumnPaste('姓名\t奖品\n小明\t咖啡\n小红\t安全')).toEqual({
      isTwoColumn: true,
      left: ['小明', '小红'],
      right: ['咖啡', '安全'],
    });

    expect(detectTwoColumnPaste('single\trow').isTwoColumn).toBe(false);
    expect(detectTwoColumnPaste('a\tb\tc\nd\te\tf').isTwoColumn).toBe(false);
    expect(detectTwoColumnPaste('김철수\n이영희').isTwoColumn).toBe(false);
  });

  it('classifies blank vs prize labels across languages, emojis, and locale defaults', () => {
    for (const blank of [
      '',
      '💨',
      '꽝',
      '꽝~!',
      '😢 꽝',
      '🙅‍♂️ 통과',
      '통과 1',
      'SAFE!',
      'Miss 2',
      '❌ Pass',
      'はずれ 3',
      'セーフ!',
      '谢谢参与!',
      '安全',
    ]) {
      expect(isBlankRewardLabel(blank), `expected blank: ${blank}`).toBe(true);
    }

    for (const prize of [
      '🔥',
      '🔥 꽝',
      '👑 대상',
      '☕ 커피 쏘기',
      '🎧 AirPods',
      '当たり',
      '特等奖',
    ]) {
      expect(isBlankRewardLabel(prize), `expected prize: ${prize}`).toBe(false);
    }

    for (const { code } of SUPPORTED_LOCALES) {
      const { blankFillLabel, prizeFillLabel } = getDict(code).rosterDefaults;
      expect(isBlankRewardLabel(blankFillLabel), `${code} blankFillLabel`).toBe(true);
      expect(isBlankRewardLabel(prizeFillLabel), `${code} prizeFillLabel`).toBe(false);
    }
  });

  it('balances missing rewards, missing participants, and empty inputs cleanly', () => {
    const paddedRewards = buildBalancedRoster('A, B, C, D', 'Prize x2', TEST_DEFAULTS);
    expect(paddedRewards.participants.map((p) => p.name)).toEqual(['A', 'B', 'C', 'D']);
    expect(paddedRewards.rewards.map((r) => r.label)).toEqual([
      'Prize',
      'Prize',
      'Miss',
      'Miss',
    ]);

    const paddedPlayers = buildBalancedRoster('Solo', 'P1, P2, P3', TEST_DEFAULTS);
    expect(paddedPlayers.participants.map((p) => p.name)).toEqual([
      'Solo',
      'Player 2',
      'Player 3',
    ]);

    const empty = buildBalancedRoster('', '', TEST_DEFAULTS);
    expect(empty.participants).toHaveLength(2);
    expect(empty.rewards.map((r) => r.label)).toEqual(['Win', 'Miss']);
  });
});

describe('Ghost Leg Ladder Engine', () => {
  const densities: LadderDensity[] = ['sparse', 'normal', 'dense'];

  it.each(
    densities.flatMap((density) =>
      [2, 4, 12, 30, 60].map((laneCount) => [density, laneCount] as const),
    ),
  )(
    'matches Ghost Leg oracle, bijection, and populates every gap for %s / %i lanes',
    (density, laneCount) => {
      const board = generateLadderBoard({
        laneCount,
        density,
        seed: 20261218 + laneCount,
        eventsEnabled: true,
      });

      expect(board.paths).toHaveLength(laneCount);
      expect(new Set(board.paths.map((p) => p.endCol)).size).toBe(laneCount);

      const rungCountsByCol = new Array<number>(laneCount - 1).fill(0);
      for (const rung of board.rungs) {
        rungCountsByCol[rung.col] = (rungCountsByCol[rung.col] ?? 0) + 1;
      }
      for (let col = 0; col < laneCount - 1; col++) {
        expect(
          rungCountsByCol[col],
          `${density} laneCount=${laneCount} gap ${col} starved`,
        ).toBeGreaterThanOrEqual(1);
      }

      for (const path of board.paths) {
        const oracle = traceGhostLegOracle(board, path.startCol);
        expect(path.endCol).toBe(oracle.endCol);
        expect(path.turnCount).toBe(oracle.turns);
      }
    },
  );

  it('maintains rung clearance, bounds, event clearance, and full seed determinism', () => {
    const a = generateLadderBoard({
      laneCount: 16,
      density: 'dense',
      seed: 424242,
      eventsEnabled: true,
    });
    const b = generateLadderBoard({
      laneCount: 16,
      density: 'dense',
      seed: 424242,
      eventsEnabled: true,
    });

    expect(a.rungs).toEqual(b.rungs);
    expect(a.trackEvents).toEqual(b.trackEvents);
    expect(a.paths.map((p) => p.endCol)).toEqual(b.paths.map((p) => p.endCol));
    expect(a.rungs.some((r) => r.isTwist)).toBe(true);
    expect(a.trackEvents.length).toBeGreaterThan(0);

    for (let i = 0; i < a.rungs.length; i++) {
      const r1 = a.rungs[i]!;
      expect(r1.y).toBeGreaterThanOrEqual(RUNG_Y_MIN);
      expect(r1.y).toBeLessThanOrEqual(RUNG_Y_MAX);
      for (let j = i + 1; j < a.rungs.length; j++) {
        const r2 = a.rungs[j]!;
        const colDiff = Math.abs(r1.col - r2.col);
        if (colDiff === 0) {
          expect(Math.abs(r1.y - r2.y)).toBeGreaterThanOrEqual(0.068 - 1e-9);
        } else if (colDiff === 1) {
          expect(Math.abs(r1.y - r2.y)).toBeGreaterThanOrEqual(0.028 - 1e-9);
        }
      }
    }

    for (const ev of a.trackEvents) {
      for (const rung of a.rungs) {
        if (rung.col === ev.col || rung.col + 1 === ev.col) {
          expect(Math.abs(rung.y - ev.y)).toBeGreaterThanOrEqual(0.048 - 1e-9);
        }
      }
    }

    const classic = generateLadderBoard({
      laneCount: 10,
      density: 'normal',
      seed: 9999,
      eventsEnabled: false,
    });
    expect(classic.trackEvents).toHaveLength(0);
    expect(classic.rungs.some((r) => r.isTwist)).toBe(false);
  });

  it('interpolates mid-vertical, mid-rung, and clamped out-of-range distances accurately', () => {
    const board = generateLadderBoard({
      laneCount: 4,
      density: 'normal',
      seed: 101,
      eventsEnabled: false,
    });
    const path = board.paths.find((p) => p.turnCount > 0)!;

    expect(sampleRunnerPath(path, -10)).toEqual({ col: path.startCol, y: 0 });
    expect(sampleRunnerPath(path, path.totalDist + 10)).toEqual({
      col: path.endCol,
      y: 1,
    });

    const vertIdx = path.points.findIndex(
      (pt, idx) =>
        idx < path.points.length - 1 &&
        pt.col === path.points[idx + 1]!.col &&
        path.points[idx + 1]!.y > pt.y,
    );
    expect(vertIdx).toBeGreaterThanOrEqual(0);
    const vA = path.points[vertIdx]!;
    const vB = path.points[vertIdx + 1]!;
    const midVert = sampleRunnerPath(path, (vA.dist + vB.dist) / 2);
    expect(midVert.col).toBeCloseTo(vA.col, 5);
    expect(midVert.y).toBeCloseTo((vA.y + vB.y) / 2, 5);

    const horizIdx = path.points.findIndex(
      (pt, idx) => idx < path.points.length - 1 && pt.col !== path.points[idx + 1]!.col,
    );
    expect(horizIdx).toBeGreaterThan(0);
    const hA = path.points[horizIdx]!;
    const hB = path.points[horizIdx + 1]!;
    const midHoriz = sampleRunnerPath(path, (hA.dist + hB.dist) / 2);
    expect(midHoriz.col).toBeCloseTo((hA.col + hB.col) / 2, 5);
    expect(midHoriz.y).toBeCloseTo(hA.y, 5);
  });
});

describe('Headless RaceEngine Simulation', () => {
  function setupEngine(eventsEnabled = true, seed = 777) {
    const signals: RaceSignal[] = [];
    const engine = new RaceEngine((s) => signals.push(s), () => 0.5);
    const { participants, rewards } = buildBalancedRoster(
      'Alice, Bob, Cara, Dan',
      'Coffee, Miss, Pizza, Miss',
      TEST_DEFAULTS,
    );
    const board = generateLadderBoard({
      laneCount: 4,
      density: 'normal',
      seed,
      eventsEnabled,
    });
    engine.setBoard(board, participants, rewards);
    engine.setSpeed('turbo');
    return { engine, signals, board, participants, rewards };
  }

  it('completes a mass race on the exact tick the final runner arrives', () => {
    const { engine, signals, board } = setupEngine(true);
    engine.startAll();
    expect(engine.getRaceState()).toBe('racing');

    let finishTick = -1;
    let allFinishedTick = -1;
    for (let tick = 0; tick < 400 && engine.getRaceState() !== 'finished'; tick++) {
      const beforeFinishes = signals.filter((s) => s.type === 'runnerFinish').length;
      const beforeAll = signals.filter((s) => s.type === 'allFinished').length;
      engine.step(0.05);
      const afterFinishes = signals.filter((s) => s.type === 'runnerFinish').length;
      const afterAll = signals.filter((s) => s.type === 'allFinished').length;
      if (beforeFinishes < 4 && afterFinishes === 4) finishTick = tick;
      if (beforeAll === 0 && afterAll === 1) allFinishedTick = tick;
    }

    expect(engine.getRaceState()).toBe('finished');
    expect(finishTick).toBeGreaterThanOrEqual(0);
    expect(allFinishedTick).toBe(finishTick);

    const results = engine.getResults();
    expect(results).toHaveLength(4);
    expect(new Set(results.map((r) => r.endCol)).size).toBe(4);
    for (const res of results) {
      expect(res.endCol).toBe(board.paths[res.startCol]!.endCol);
    }
  });

  it('reveals every twist rung exactly once and fires photo-finish and track events in solo chases', () => {
    const { engine, signals, board } = setupEngine(true);
    const expectedTwistIds = board.rungs.filter((r) => r.isTwist).map((r) => r.id);
    expect(expectedTwistIds.length).toBeGreaterThan(0);

    engine.setSpeed('normal');
    for (let i = 0; i < 4; i++) {
      engine.startNextSingle();
      for (let step = 0; step < 500 && engine.getRaceState() === 'racing'; step++) {
        engine.step(0.04);
      }
    }

    const revealedIds = signals
      .filter((s): s is Extract<RaceSignal, { type: 'twistReveal' }> => s.type === 'twistReveal')
      .map((s) => s.rungId);
    expect(revealedIds).toHaveLength(expectedTwistIds.length);
    expect(new Set(revealedIds)).toEqual(new Set(expectedTwistIds));

    expect(signals.filter((s) => s.type === 'photoFinishStart')).toHaveLength(4);
    expect(signals.filter((s) => s.type === 'photoFinishEnd')).toHaveLength(4);

    expect(board.trackEvents.length).toBeGreaterThan(0);
    const triggeredEventIds = signals
      .filter(
        (s): s is Extract<RaceSignal, { type: 'boost' | 'slow' }> =>
          s.type === 'boost' || s.type === 'slow',
      )
      .map((s) => s.eventId);
    expect(triggeredEventIds).toHaveLength(board.trackEvents.length);
    expect(new Set(triggeredEventIds)).toEqual(new Set(board.trackEvents.map((e) => e.id)));

    for (const state of engine.getRunnerStates()) {
      expect(state.finished).toBe(true);
      expect(state.boosted).toBe(false);
      expect(state.slowed).toBe(false);
    }
  });

  it('does not spoil unfinished winners on reward click, clears focus, and toggles highlight after finish', () => {
    const { engine, board } = setupEngine(false);
    engine.startSingle(0);
    expect(engine.getFocusedRunnerId()).toBe(0);
    engine.step(0.05);

    expect(engine.highlightByRewardCol(0)).toEqual({ targetCol: 0, matched: false });
    expect(engine.getFocusedRunnerId()).toBeNull();
    expect(engine.getHighlightedId()).toBe(0);

    engine.startAll();
    expect(engine.getHighlightedId()).toBeNull();
    engine.step(0.05);

    for (let col = 0; col < 4; col++) {
      const res = engine.highlightByRewardCol(col);
      expect(res).toEqual({ targetCol: col, matched: false });
      expect(engine.getFocusedRunnerId()).toBeNull();
      expect(engine.getHighlightedId()).toBeNull();
    }

    engine.revealAll();
    const targetCol = 2;
    const winnerPath = board.paths.find((p) => p.endCol === targetCol)!;
    expect(engine.highlightByRewardCol(targetCol)).toEqual({
      targetCol,
      matched: true,
    });
    expect(engine.getHighlightedId()).toBe(winnerPath.participantId);

    expect(engine.highlightByRewardCol(targetCol)).toEqual({
      targetCol,
      matched: true,
    });
    expect(engine.getHighlightedId()).toBeNull();
  });

  it('clears focus/highlight and active boost/slow states cleanly on finish and revealAll', () => {
    const { engine, board } = setupEngine(true);
    engine.setSpeed('turbo');
    engine.startAll();

    let sawActiveEffect = false;
    for (let i = 0; i < 400 && !sawActiveEffect; i++) {
      engine.step(0.04);
      sawActiveEffect = engine
        .getRunnerStates()
        .some((r) => !r.finished && (r.boosted || r.slowed));
    }
    expect(sawActiveEffect).toBe(true);

    expect(engine.revealAll()).toBe(true);
    expect(engine.getFocusedRunnerId()).toBeNull();
    expect(engine.getHighlightedId()).toBeNull();
    for (const state of engine.getRunnerStates()) {
      expect(state.finished).toBe(true);
      expect(state.boosted).toBe(false);
      expect(state.slowed).toBe(false);
    }

    // Re-run solo after finish to verify finished re-click and selectResultRunner.
    engine.startNextSingle();
    expect(engine.getFocusedRunnerId()).toBe(0);
    expect(engine.getHighlightedId()).toBe(0);
    for (let i = 0; i < 400 && engine.getRaceState() === 'racing'; i++) {
      engine.step(0.05);
    }

    const reclick = engine.startSingle(0);
    expect(reclick).toEqual({ action: 'highlighted', targetCol: board.paths[0]!.endCol });
    expect(engine.getFocusedRunnerId()).toBeNull();
    expect(engine.getHighlightedId()).toBeNull();

    engine.startSingle(1);
    expect(engine.getHighlightedId()).toBe(1);
    expect(engine.revealAll()).toBe(true);
    expect(engine.getFocusedRunnerId()).toBeNull();
    expect(engine.getHighlightedId()).toBeNull();

    expect(engine.selectResultRunner(2)).toBe(board.paths[2]!.endCol);
    expect(engine.getHighlightedId()).toBe(2);
    expect(engine.getFocusedRunnerId()).toBeNull();
    expect(engine.selectResultRunner(999)).toBeNull();
  });

  it('cycles active runner focus on startNextSingle during a mass race without resetting', () => {
    const { engine, signals } = setupEngine(false);
    engine.startAll();
    engine.step(0.05);

    const outcome1 = engine.startNextSingle();
    const outcome2 = engine.startNextSingle();

    expect(signals.some((s) => s.type === 'reset')).toBe(false);
    expect(engine.getActiveRunnerSnapshots()).toHaveLength(4);
    expect(outcome1?.action).toBe('focused');
    expect(outcome2?.action).toBe('focused');
    expect(engine.getFocusedRunnerId()).toBe(1);
  });

  it('guards repeat revealAll calls and auto-resets on startNextSingle and startAll after finish', () => {
    const { engine, signals } = setupEngine(false);
    expect(engine.revealAll()).toBe(true);
    expect(engine.getRaceState()).toBe('finished');
    expect(engine.getResults()).toHaveLength(4);
    expect(signals.filter((s) => s.type === 'allFinished')).toHaveLength(1);

    expect(engine.revealAll()).toBe(false);
    expect(signals.filter((s) => s.type === 'allFinished')).toHaveLength(1);

    engine.startNextSingle();
    expect(signals.filter((s) => s.type === 'reset')).toHaveLength(1);
    expect(engine.getRaceState()).toBe('racing');
    expect(engine.getActiveRunnerSnapshots()).toHaveLength(1);

    engine.revealAll();
    engine.startAll();
    expect(signals.filter((s) => s.type === 'reset')).toHaveLength(2);
    expect(engine.getRaceState()).toBe('racing');
    expect(engine.getActiveRunnerSnapshots()).toHaveLength(4);
  });
});

describe('Share Codec, Colors, and i18n Integrity', () => {
  it('round-trips both true and false flags, handles omitted optionals, and rejects malformed hashes', () => {
    const falseFlags: GameConfig = {
      locale: 'ja',
      participantsText: 'ハルト\nユイ',
      rewardsText: '☕ コーヒー\nはずれ',
      density: 'sparse',
      speed: 'normal',
      mysteryCurtain: false,
      eventsEnabled: false,
      muted: false,
      seed: 123456,
    };

    expect(
      decodeConfigFromShareHash(`#s=${encodeConfigToShareHash(falseFlags)}`),
    ).toEqual({
      locale: 'ja',
      participantsText: falseFlags.participantsText,
      rewardsText: falseFlags.rewardsText,
      density: 'sparse',
      seed: 123456,
      mysteryCurtain: false,
      eventsEnabled: false,
    });

    const trueFlags: GameConfig = {
      ...falseFlags,
      locale: 'en',
      density: 'dense',
      mysteryCurtain: true,
      eventsEnabled: true,
      seed: 987654,
    };

    expect(decodeConfigFromShareHash(encodeConfigToShareHash(trueFlags))).toEqual({
      locale: 'en',
      participantsText: trueFlags.participantsText,
      rewardsText: trueFlags.rewardsText,
      density: 'dense',
      seed: 987654,
      mysteryCurtain: true,
      eventsEnabled: true,
    });

    const minimalPayload = btoa(JSON.stringify({ p: 'A\nB', r: '1\n2', l: 'xx', s: 0.5 }));
    const minimalDecoded = decodeConfigFromShareHash(minimalPayload);
    expect(minimalDecoded).not.toBeNull();
    expect('locale' in minimalDecoded!).toBe(false);
    expect(minimalDecoded!.density).toBe('normal');
    expect(minimalDecoded!.mysteryCurtain).toBe(false);
    expect(minimalDecoded!.eventsEnabled).toBe(true);
    expect(Number.isInteger(minimalDecoded!.seed)).toBe(true);
    expect(minimalDecoded!.seed).toBeGreaterThanOrEqual(1);

    expect(decodeConfigFromShareHash('')).toBeNull();
    expect(decodeConfigFromShareHash('not-valid-base64!!!')).toBeNull();
    expect(decodeConfigFromShareHash(btoa('{"p":123}'))).toBeNull();
  });

  it('orders winners before blanks in formatted share text', () => {
    const { participants, rewards } = buildBalancedRoster(
      'A, B',
      'Miss, 🏆 Gold',
      TEST_DEFAULTS,
    );
    const text = formatResultsAsText(
      [
        {
          participant: participants[0]!,
          reward: rewards[0]!,
          startCol: 0,
          endCol: 0,
          finishOrder: 1,
          turnCount: 2,
          hitTwist: false,
        },
        {
          participant: participants[1]!,
          reward: rewards[1]!,
          startCol: 1,
          endCol: 1,
          finishOrder: 2,
          turnCount: 3,
          hitTwist: true,
        },
      ],
      { title: 'TITLE', summary: (t, w, b) => `${t}/${w}/${b}`, twistTag: ' TWIST' },
    );

    const lines = text.split('\n');
    expect(lines[3]).toContain('B  ➜  🏆 Gold TWIST');
    expect(lines[4]).toContain('A  ➜  Miss');
  });

  it('generates distinct, valid neon colors across all 60 lanes', () => {
    const seenHex = new Set<string>();
    const seenNum = new Set<number>();
    for (let i = 0; i < MAX_LANES; i++) {
      const { color, accentHex } = getParticipantColor(i);
      expect(color).toMatch(/^#[0-9A-F]{6}$/);
      expect(accentHex).toBeGreaterThanOrEqual(0);
      expect(accentHex).toBeLessThanOrEqual(0xffffff);
      seenHex.add(color);
      seenNum.add(accentHex);
    }
    expect(seenHex.size).toBe(MAX_LANES);
    expect(seenNum.size).toBe(MAX_LANES);
  });

  it('keeps preset IDs and participant-reward counts consistent across every locale', () => {
    const baseIds = getDict('ko').presets.map((p) => p.id);
    for (const { code } of SUPPORTED_LOCALES) {
      const dict = getDict(code);
      expect(dict.presets.map((p) => p.id)).toEqual(baseIds);
      for (const preset of dict.presets) {
        const pCount = parseBulkItems(preset.participants).items.length;
        const rCount = parseBulkItems(preset.rewards).items.length;
        expect(pCount, `${code}:${preset.id}`).toBe(rCount);
        expect(
          findMatchingPresetId(`  ${preset.participants}\n`, `${preset.rewards}  `),
        ).toBe(preset.id);
      }
    }
    expect(findMatchingPresetId('Custom1\nCustom2', 'Prize1\nPrize2')).toBeNull();
  });
});
