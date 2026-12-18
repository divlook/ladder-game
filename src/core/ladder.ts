import { MIN_LANES, RUNG_Y_MAX, RUNG_Y_MIN } from './constants';
import { shuffleInPlace } from './shuffle';
import type {
  LadderBoard,
  LadderDensity,
  LadderRung,
  PathPoint,
  RunnerPath,
  TrackEventNode,
} from './types';

// Mulberry32 keeps shared URL seeds deterministic across browsers and platforms.
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateRandomSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff) + 1;
}

const DENSITY_CONFIG: Record<
  LadderDensity,
  { rungsPerGapMin: number; rungsPerGapMax: number; minSameColGap: number; minAdjColGap: number }
> = {
  sparse: {
    rungsPerGapMin: 2,
    rungsPerGapMax: 4,
    minSameColGap: 0.13,
    minAdjColGap: 0.05,
  },
  normal: {
    rungsPerGapMin: 4,
    rungsPerGapMax: 6,
    minSameColGap: 0.095,
    minAdjColGap: 0.036,
  },
  dense: {
    rungsPerGapMin: 6,
    rungsPerGapMax: 9,
    minSameColGap: 0.068,
    minAdjColGap: 0.028,
  },
};

export function generateLadderBoard(options: {
  laneCount: number;
  density: LadderDensity;
  seed: number;
  eventsEnabled: boolean;
}): LadderBoard {
  const laneCount = Math.max(MIN_LANES, Math.floor(options.laneCount));
  const { density, seed, eventsEnabled } = options;
  const rng = createSeededRng(seed);
  const cfg = DENSITY_CONFIG[density];

  const rungs: LadderRung[] = [];
  let rungCounter = 0;

  const canPlaceRung = (col: number, y: number): boolean => {
    for (const existing of rungs) {
      const colDiff = Math.abs(existing.col - col);
      if (colDiff === 0 && Math.abs(existing.y - y) < cfg.minSameColGap) {
        return false;
      }
      if (colDiff === 1 && Math.abs(existing.y - y) < cfg.minAdjColGap) {
        return false;
      }
    }
    return true;
  };

  const gapCount = laneCount - 1;
  for (let col = 0; col < gapCount; col++) {
    const targetCount =
      cfg.rungsPerGapMin +
      Math.floor(rng() * (cfg.rungsPerGapMax - cfg.rungsPerGapMin + 1));

    for (let slot = 0; slot < targetCount; slot++) {
      const bandStart = RUNG_Y_MIN + ((RUNG_Y_MAX - RUNG_Y_MIN) * slot) / targetCount;
      const bandEnd = RUNG_Y_MIN + ((RUNG_Y_MAX - RUNG_Y_MIN) * (slot + 1)) / targetCount;

      let placed = false;
      for (let attempt = 0; attempt < 28; attempt++) {
        const y =
          attempt < 16
            ? bandStart + rng() * (bandEnd - bandStart)
            : RUNG_Y_MIN + rng() * (RUNG_Y_MAX - RUNG_Y_MIN);
        if (canPlaceRung(col, y)) {
          rungs.push({ id: `r-${rungCounter++}`, col, y, isTwist: false });
          placed = true;
          break;
        }
      }

      if (!placed) {
        for (let step = 0; step < 40; step++) {
          const y = RUNG_Y_MIN + ((RUNG_Y_MAX - RUNG_Y_MIN) * (step + 0.5)) / 40;
          if (canPlaceRung(col, y)) {
            rungs.push({ id: `r-${rungCounter++}`, col, y, isTwist: false });
            break;
          }
        }
      }
    }
  }

  rungs.sort((a, b) => a.y - b.y || a.col - b.col);

  if (eventsEnabled && rungs.length >= 2) {
    const lowerCandidates = shuffleInPlace(
      rungs.filter((r) => r.y >= 0.68 && r.y <= 0.89),
      rng,
    );

    const maxTwists = Math.max(1, Math.min(4, Math.floor(laneCount / 2.2)));
    const usedTwistCols = new Set<number>();
    let twistPicked = 0;

    for (const candidate of lowerCandidates) {
      if (twistPicked >= maxTwists) break;
      if (usedTwistCols.has(candidate.col)) continue;
      candidate.isTwist = true;
      usedTwistCols.add(candidate.col);
      twistPicked++;
    }
  }

  const trackEvents: TrackEventNode[] = [];
  if (eventsEnabled) {
    const desiredEvents = Math.min(Math.max(2, Math.round(laneCount * 0.85)), 26);
    let eventCounter = 0;

    for (let i = 0; i < desiredEvents; i++) {
      for (let attempt = 0; attempt < 25; attempt++) {
        const col = Math.floor(rng() * laneCount);
        const y = 0.14 + rng() * 0.64;

        const nearRung = rungs.some(
          (r) => (r.col === col || r.col + 1 === col) && Math.abs(r.y - y) < 0.048,
        );
        if (nearRung) continue;

        const nearEvent = trackEvents.some(
          (ev) => ev.col === col && Math.abs(ev.y - y) < 0.16,
        );
        if (nearEvent) continue;

        trackEvents.push({
          id: `ev-${eventCounter++}`,
          kind: rng() < 0.62 ? 'boost' : 'slow',
          col,
          y,
        });
        break;
      }
    }
    trackEvents.sort((a, b) => a.y - b.y || a.col - b.col);
  }

  const paths = computeAllPaths(laneCount, rungs, trackEvents);

  return {
    laneCount,
    density,
    rungs,
    trackEvents,
    paths,
  };
}

function computeAllPaths(
  laneCount: number,
  rungs: LadderRung[],
  trackEvents: TrackEventNode[],
): RunnerPath[] {
  const horizWeight = Math.max(0.065, Math.min(0.16, 0.85 / Math.max(4, laneCount)));
  const paths: RunnerPath[] = [];

  for (let startCol = 0; startCol < laneCount; startCol++) {
    let col = startCol;
    let currentY = 0;
    let dist = 0;
    let turnCount = 0;
    let twistCount = 0;

    const points: PathPoint[] = [{ col, y: 0, dist: 0 }];

    const appendVerticalWithEvents = (targetY: number) => {
      const segmentEvents = trackEvents.filter(
        (ev) => ev.col === col && ev.y > currentY + 0.001 && ev.y < targetY - 0.001,
      );
      for (const ev of segmentEvents) {
        dist += ev.y - currentY;
        currentY = ev.y;
        points.push({
          col,
          y: currentY,
          dist,
          event: { type: ev.kind, eventId: ev.id },
        });
      }
      if (targetY > currentY) {
        dist += targetY - currentY;
        currentY = targetY;
      }
    };

    for (const rung of rungs) {
      if (rung.y <= currentY) continue;
      if (rung.col === col || rung.col + 1 === col) {
        appendVerticalWithEvents(rung.y);
        points.push({
          col,
          y: rung.y,
          dist,
          event: { type: rung.isTwist ? 'twist' : 'turn', rungId: rung.id },
        });

        col = rung.col === col ? col + 1 : col - 1;
        dist += horizWeight;
        turnCount++;
        if (rung.isTwist) twistCount++;

        points.push({
          col,
          y: rung.y,
          dist,
          event: { type: 'turn', rungId: rung.id },
        });
      }
    }

    appendVerticalWithEvents(1);
    points.push({ col, y: 1, dist });

    paths.push({
      participantId: startCol,
      startCol,
      endCol: col,
      points,
      totalDist: dist,
      turnCount,
      twistCount,
    });
  }

  return paths;
}

export function sampleRunnerPath(path: RunnerPath, d: number): { col: number; y: number } {
  const clamped = Math.max(0, Math.min(d, path.totalDist));
  const pts = path.points;
  if (pts.length < 2) {
    return { col: path.startCol, y: 0 };
  }

  let low = 0;
  let high = pts.length - 2;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const a = pts[mid]!;
    const b = pts[mid + 1]!;
    if (clamped < a.dist) {
      high = mid - 1;
    } else if (clamped > b.dist) {
      low = mid + 1;
    } else {
      const span = b.dist - a.dist;
      const t = span > 1e-6 ? (clamped - a.dist) / span : 1;
      return {
        col: a.col + (b.col - a.col) * t,
        y: a.y + (b.y - a.y) * t,
      };
    }
  }

  const last = pts[pts.length - 1]!;
  return { col: last.col, y: last.y };
}
