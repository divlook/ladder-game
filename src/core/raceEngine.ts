import { sampleRunnerPath } from './ladder';
import type {
  ActiveRunnerSnapshot,
  LadderBoard,
  Participant,
  RaceResult,
  RaceSignal,
  RaceSpeed,
  RaceState,
  Reward,
  RunnerFrameState,
  RunnerPath,
} from './types';

const SPEED_UNITS_PER_SEC: Record<RaceSpeed, number> = {
  dramatic: 0.21,
  normal: 0.32,
  turbo: 0.62,
};

interface RunnerRuntime {
  participant: Participant;
  path: RunnerPath;
  col: number;
  y: number;
  dist: number;
  delay: number;
  paceFactor: number;
  boostTimer: number;
  slowTimer: number;
  nextWaypointIdx: number;
  hitTwist: boolean;
  finished: boolean;
  finishOrder: number;
}

export class RaceEngine {
  private board: LadderBoard | null = null;
  private participants: Participant[] = [];
  private rewards: Reward[] = [];
  private speed: RaceSpeed = 'normal';

  private runners = new Map<number, RunnerRuntime>();
  private results = new Map<number, RaceResult>();
  private revealedTwists = new Set<string>();
  private finishCounter = 0;
  private raceState: RaceState = 'idle';
  private highlightedId: number | null = null;
  private focusedRunnerId: number | null = null;
  private timeScaleDip = 1;
  private timeScaleDipTimer = 0;
  private photoFinishActive = false;
  private photoFinishTriggeredFor = new Set<number>();

  private readonly onSignal: (signal: RaceSignal) => void;
  private readonly rng: () => number;

  constructor(onSignal: (signal: RaceSignal) => void, rng: () => number = Math.random) {
    this.onSignal = onSignal;
    this.rng = rng;
  }

  public setSpeed(speed: RaceSpeed): void {
    this.speed = speed;
  }

  public setBoard(
    board: LadderBoard,
    participants: Participant[],
    rewards: Reward[],
  ): void {
    this.board = board;
    this.participants = participants;
    this.rewards = rewards;
    this.clearRuntimeState();
    this.transitionState('idle');
  }

  public getBoard(): LadderBoard | null {
    return this.board;
  }

  public getParticipants(): readonly Participant[] {
    return this.participants;
  }

  public getRewards(): readonly Reward[] {
    return this.rewards;
  }

  public getRaceState(): RaceState {
    return this.raceState;
  }

  public getFocusedRunnerId(): number | null {
    return this.focusedRunnerId;
  }

  public getHighlightedId(): number | null {
    return this.highlightedId;
  }

  public isPhotoFinishActive(): boolean {
    return this.photoFinishActive;
  }

  public getResults(): RaceResult[] {
    return Array.from(this.results.values()).sort(
      (a, b) => a.finishOrder - b.finishOrder,
    );
  }

  public getRunnerStates(): RunnerFrameState[] {
    const out: RunnerFrameState[] = [];
    for (const r of this.runners.values()) {
      out.push({
        participant: r.participant,
        path: r.path,
        col: r.col,
        y: r.y,
        dist: r.dist,
        boosted: r.boostTimer > 0,
        slowed: r.slowTimer > 0,
        finished: r.finished,
      });
    }
    return out;
  }

  public getActiveRunnerSnapshots(): ActiveRunnerSnapshot[] {
    const out: ActiveRunnerSnapshot[] = [];
    for (const r of this.runners.values()) {
      out.push({ participantId: r.participant.id, finished: r.finished });
    }
    return out;
  }

  public clearFocus(): void {
    this.focusedRunnerId = null;
  }

  public selectResultRunner(participantId: number): number | null {
    const runner = this.runners.get(participantId);
    if (!runner) return null;
    this.focusedRunnerId = null;
    this.highlightedId = participantId;
    return runner.path.endCol;
  }

  private toggleHighlight(participantId: number): void {
    this.highlightedId = this.highlightedId === participantId ? null : participantId;
  }

  public highlightByRewardCol(rewardCol: number): { targetCol: number; matched: boolean } | null {
    if (!this.board) return null;
    const match = this.board.paths.find((p) => p.endCol === rewardCol);
    if (!match) return null;
    this.focusedRunnerId = null;
    const runner = this.runners.get(match.participantId);
    if (runner?.finished) {
      this.toggleHighlight(match.participantId);
      return { targetCol: rewardCol, matched: true };
    }
    return { targetCol: rewardCol, matched: false };
  }

  public startSingle(
    participantId: number,
  ): { action: 'launched' | 'focused' | 'highlighted'; targetCol: number } | null {
    if (!this.board) return null;

    const existing = this.runners.get(participantId);
    if (existing) {
      if (existing.finished) {
        this.focusedRunnerId = null;
        this.toggleHighlight(participantId);
        return { action: 'highlighted', targetCol: existing.path.endCol };
      }
      this.focusedRunnerId = participantId;
      this.highlightedId = participantId;
      return { action: 'focused', targetCol: existing.col };
    }

    const spawned = this.spawnRunner(participantId, 0, 1);
    if (!spawned) return null;

    this.highlightedId = participantId;
    this.focusedRunnerId = participantId;
    this.onSignal({ type: 'launch', participantIds: [participantId] });
    this.transitionState('racing');
    return { action: 'launched', targetCol: spawned.col };
  }

  public startNextSingle(): { action: 'launched' | 'focused' | 'highlighted'; targetCol: number } | null {
    if (!this.board || this.participants.length === 0) return null;
    const next = this.participants.find((p) => !this.runners.has(p.id));
    if (next) return this.startSingle(next.id);

    if (this.results.size >= this.participants.length) {
      this.reset();
      return this.startSingle(this.participants[0]!.id);
    }

    const activeRunners = Array.from(this.runners.values()).filter((r) => !r.finished);
    if (activeRunners.length === 0) return null;
    const curIdx = activeRunners.findIndex((r) => r.participant.id === this.focusedRunnerId);
    const target = activeRunners[(curIdx + 1) % activeRunners.length]!;
    return this.startSingle(target.participant.id);
  }

  public startAll(): void {
    if (!this.board) return;
    if (this.results.size >= this.participants.length) {
      this.reset();
    }

    const launched: number[] = [];
    for (const p of this.participants) {
      if (this.runners.has(p.id)) continue;
      const stagger = this.rng() * 0.14;
      const pace = 0.94 + this.rng() * 0.13;
      if (this.spawnRunner(p.id, stagger, pace)) {
        launched.push(p.id);
      }
    }

    if (launched.length === 0) return;
    this.highlightedId = null;
    this.focusedRunnerId = null;
    this.onSignal({ type: 'launch', participantIds: launched });
    this.transitionState('racing');
  }

  public revealAll(): boolean {
    if (!this.board || this.raceState === 'finished') return false;

    for (const rung of this.board.rungs) {
      if (rung.isTwist) this.revealedTwists.add(rung.id);
    }

    for (const p of this.participants) {
      const runner = this.runners.get(p.id) ?? this.spawnRunner(p.id, 0, 1);
      if (!runner || runner.finished) continue;
      runner.dist = runner.path.totalDist;
      runner.col = runner.path.endCol;
      runner.y = 1;
      runner.hitTwist = runner.path.twistCount > 0;
      this.completeRunner(runner, true);
    }

    this.highlightedId = null;
    this.focusedRunnerId = null;
    this.setPhotoFinish(false);
    this.transitionState('finished');
    this.onSignal({ type: 'allFinished' });
    return true;
  }

  private reset(): void {
    this.clearRuntimeState();
    this.transitionState('idle');
    this.onSignal({ type: 'reset' });
  }

  public step(rawDt: number): void {
    if (this.timeScaleDipTimer > 0) {
      this.timeScaleDipTimer -= rawDt;
      if (this.timeScaleDipTimer <= 0) {
        this.timeScaleDip = 1;
      }
    }

    let timeScale = this.timeScaleDip;
    if (this.photoFinishActive && this.speed !== 'turbo') {
      timeScale = Math.min(timeScale, 0.36);
    }

    const simDt = rawDt * timeScale;
    const baseSpeed = SPEED_UNITS_PER_SEC[this.speed];

    let activeCount = 0;
    for (const r of this.runners.values()) {
      if (!r.finished) activeCount++;
    }

    let anyRunning = false;
    let shouldPhotoFinish = false;

    for (const runner of this.runners.values()) {
      if (runner.finished) continue;

      if (runner.delay > 0) {
        runner.delay -= simDt;
        anyRunning = true;
        continue;
      }

      if (runner.boostTimer > 0) {
        runner.boostTimer = Math.max(0, runner.boostTimer - rawDt);
      }
      if (runner.slowTimer > 0) {
        runner.slowTimer = Math.max(0, runner.slowTimer - rawDt);
      }

      const speedMult =
        runner.boostTimer > 0 ? 1.95 : runner.slowTimer > 0 ? 0.52 : 1;
      runner.dist = Math.min(
        runner.path.totalDist,
        runner.dist + baseSpeed * runner.paceFactor * speedMult * simDt,
      );

      const pts = runner.path.points;
      while (
        runner.nextWaypointIdx < pts.length &&
        pts[runner.nextWaypointIdx]!.dist <= runner.dist
      ) {
        const wp = pts[runner.nextWaypointIdx]!;
        runner.nextWaypointIdx++;
        if (!wp.event) continue;

        switch (wp.event.type) {
          case 'turn':
            this.onSignal({
              type: 'rungTurn',
              participant: runner.participant,
              rungId: wp.event.rungId,
              col: wp.col,
              y: wp.y,
            });
            break;
          case 'twist':
            runner.hitTwist = true;
            this.revealTwistOnce(wp.event.rungId, runner.participant, activeCount);
            break;
          case 'boost':
            runner.boostTimer = 1.15;
            runner.slowTimer = 0;
            this.onSignal({
              type: 'boost',
              participant: runner.participant,
              eventId: wp.event.eventId,
              col: wp.col,
              y: wp.y,
              announce: activeCount <= 3 || this.focusedRunnerId === runner.participant.id,
            });
            break;
          case 'slow':
            runner.slowTimer = 1.05;
            runner.boostTimer = 0;
            this.onSignal({
              type: 'slow',
              participant: runner.participant,
              eventId: wp.event.eventId,
              col: wp.col,
              y: wp.y,
              announce: activeCount <= 3 || this.focusedRunnerId === runner.participant.id,
            });
            break;
        }
      }

      const pos = sampleRunnerPath(runner.path, runner.dist);
      runner.col = pos.col;
      runner.y = pos.y;

      const nextWp = pts[runner.nextWaypointIdx];
      if (nextWp?.event?.type === 'twist' && nextWp.y - pos.y < 0.038) {
        this.revealTwistOnce(nextWp.event.rungId, runner.participant, activeCount);
      }

      const isFocusedOrSolo =
        activeCount === 1 || this.focusedRunnerId === runner.participant.id;
      if (
        isFocusedOrSolo &&
        this.speed !== 'turbo' &&
        pos.y >= 0.86 &&
        pos.y < 0.992
      ) {
        shouldPhotoFinish = true;
        if (!this.photoFinishTriggeredFor.has(runner.participant.id)) {
          this.photoFinishTriggeredFor.add(runner.participant.id);
          this.onSignal({ type: 'photoFinishStart', participant: runner.participant });
        }
      }

      if (runner.dist >= runner.path.totalDist) {
        this.completeRunner(runner, false);
      } else {
        anyRunning = true;
      }
    }

    this.setPhotoFinish(shouldPhotoFinish);

    if (!anyRunning && this.raceState === 'racing') {
      if (this.results.size >= this.participants.length) {
        this.transitionState('finished');
        this.onSignal({ type: 'allFinished' });
      } else {
        this.transitionState('idle');
      }
    }
  }

  private spawnRunner(
    participantId: number,
    delay: number,
    paceFactor: number,
  ): RunnerRuntime | null {
    if (!this.board) return null;
    const participant = this.participants[participantId];
    const path = this.board.paths[participantId];
    if (!participant || !path) return null;

    const runtime: RunnerRuntime = {
      participant,
      path,
      col: path.startCol,
      y: 0,
      dist: 0,
      delay,
      paceFactor,
      boostTimer: 0,
      slowTimer: 0,
      nextWaypointIdx: 1,
      hitTwist: false,
      finished: false,
      finishOrder: 0,
    };
    this.runners.set(participantId, runtime);
    return runtime;
  }

  private revealTwistOnce(
    rungId: string,
    participant: Participant,
    activeCount: number,
  ): void {
    if (this.revealedTwists.has(rungId)) return;
    this.revealedTwists.add(rungId);
    this.timeScaleDip = 0.36;
    this.timeScaleDipTimer = 0.42;
    this.onSignal({
      type: 'twistReveal',
      participant,
      rungId,
      announce: activeCount <= 2 || this.focusedRunnerId === participant.id,
    });
  }

  private completeRunner(runner: RunnerRuntime, bulk: boolean): void {
    if (runner.finished) return;
    runner.finished = true;
    runner.boostTimer = 0;
    runner.slowTimer = 0;
    this.finishCounter++;
    runner.finishOrder = this.finishCounter;

    const reward = this.rewards[runner.path.endCol]!;
    const result: RaceResult = {
      participant: runner.participant,
      reward,
      startCol: runner.path.startCol,
      endCol: runner.path.endCol,
      finishOrder: runner.finishOrder,
      turnCount: runner.path.turnCount,
      hitTwist: runner.hitTwist,
    };
    this.results.set(runner.participant.id, result);
    this.onSignal({
      type: 'runnerFinish',
      result,
      bulk,
    });
  }

  private setPhotoFinish(active: boolean): void {
    if (this.photoFinishActive === active) return;
    this.photoFinishActive = active;
    if (!active) {
      this.onSignal({ type: 'photoFinishEnd' });
    }
  }

  private transitionState(next: RaceState): void {
    if (this.raceState === next) return;
    this.raceState = next;
    this.onSignal({ type: 'stateChange', state: next });
  }

  private clearRuntimeState(): void {
    this.runners.clear();
    this.results.clear();
    this.revealedTwists.clear();
    this.finishCounter = 0;
    this.highlightedId = null;
    this.focusedRunnerId = null;
    this.timeScaleDip = 1;
    this.timeScaleDipTimer = 0;
    this.photoFinishTriggeredFor.clear();
    this.setPhotoFinish(false);
  }
}
