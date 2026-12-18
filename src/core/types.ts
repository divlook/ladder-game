import type { LOCALE_CODES } from './constants';

export type Locale = (typeof LOCALE_CODES)[number];
export type LadderDensity = 'sparse' | 'normal' | 'dense';
export type RaceSpeed = 'dramatic' | 'normal' | 'turbo';
export type RaceState = 'idle' | 'racing' | 'finished';

export interface Participant {
  id: number;
  name: string;
  color: string;
  accentHex: number;
}

export interface Reward {
  id: number;
  label: string;
  isBlank: boolean;
}

export interface LadderRung {
  id: string;
  col: number;
  y: number;
  isTwist: boolean;
}

type TrackEventKind = 'boost' | 'slow';

export interface TrackEventNode {
  id: string;
  kind: TrackEventKind;
  col: number;
  y: number;
}

type PathEvent =
  | { type: 'turn'; rungId: string }
  | { type: 'twist'; rungId: string }
  | { type: 'boost'; eventId: string }
  | { type: 'slow'; eventId: string };

export interface PathPoint {
  col: number;
  y: number;
  dist: number;
  event?: PathEvent;
}

export interface RunnerPath {
  participantId: number;
  startCol: number;
  endCol: number;
  points: PathPoint[];
  totalDist: number;
  turnCount: number;
  twistCount: number;
}

export interface LadderBoard {
  laneCount: number;
  density: LadderDensity;
  rungs: LadderRung[];
  trackEvents: TrackEventNode[];
  paths: RunnerPath[];
}

export interface RaceResult {
  participant: Participant;
  reward: Reward;
  startCol: number;
  endCol: number;
  finishOrder: number;
  turnCount: number;
  hitTwist: boolean;
}

export interface GameConfig {
  locale: Locale;
  participantsText: string;
  rewardsText: string;
  density: LadderDensity;
  speed: RaceSpeed;
  mysteryCurtain: boolean;
  eventsEnabled: boolean;
  muted: boolean;
  seed: number;
}

export interface PresetTemplate {
  id: string;
  title: string;
  subtitle: string;
  participants: string;
  rewards: string;
  density?: LadderDensity;
  mysteryCurtain?: boolean;
}

export interface RosterDefaults {
  participantPrefix: string;
  blankFillLabel: string;
  prizeFillLabel: string;
}

export interface ProjectedAnchor {
  x: number;
  y: number;
  visible: boolean;
}

export interface ActiveRunnerSnapshot {
  participantId: number;
  finished: boolean;
}

export interface ProjectionFrame {
  participants: ProjectedAnchor[];
  rewards: ProjectedAnchor[];
  lanePixelWidth: number;
  activeRunners: ActiveRunnerSnapshot[];
  focusedParticipantId: number | null;
}

export interface RunnerFrameState {
  participant: Participant;
  path: RunnerPath;
  col: number;
  y: number;
  dist: number;
  boosted: boolean;
  slowed: boolean;
  finished: boolean;
}

export type RaceSignal =
  | { type: 'launch'; participantIds: number[] }
  | { type: 'rungTurn'; participant: Participant; rungId: string; col: number; y: number }
  | { type: 'twistReveal'; participant: Participant; rungId: string; announce: boolean }
  | { type: 'boost'; participant: Participant; eventId: string; col: number; y: number; announce: boolean }
  | { type: 'slow'; participant: Participant; eventId: string; col: number; y: number; announce: boolean }
  | { type: 'photoFinishStart'; participant: Participant }
  | { type: 'photoFinishEnd' }
  | { type: 'runnerFinish'; result: RaceResult; bulk: boolean }
  | { type: 'allFinished' }
  | { type: 'stateChange'; state: RaceState }
  | { type: 'reset' };
