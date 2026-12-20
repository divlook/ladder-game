import type { LadderDensity, PresetTemplate, RaceSpeed, RosterDefaults } from '../core/types';

export interface TranslationDict {
  htmlLang: string;
  intlLocale: string;
  pageTitle: string;
  metaDescription: string;

  resetCamTitle: string;
  countPeople: (n: number) => string;
  countItems: (n: number) => string;
  btnSetup: string;
  btnSetupTitle: string;
  btnMystery: string;
  btnMysteryTitle: string;
  btnEvents: string;
  btnEventsTitle: string;
  btnMuteTitle: string;
  btnShareTitle: string;
  btnLangTitle: string;

  adPreview: string;
  stageHintHtml: string;
  overviewChip: string;
  runnerStripAria: string;
  playerBadgeTitle: (name: string) => string;

  btnRaceAll: string;
  btnRaceAgain: string;
  btnRacing: string;
  btnRaceNext: string;
  btnRaceNextTitle: string;
  btnShuffleLadder: string;
  btnShuffleLadderTitle: string;
  btnSpeedTitle: string;
  speedLabels: Record<RaceSpeed, string>;
  densityLabels: Record<LadderDensity, string>;
  btnRevealAll: string;
  btnRevealAllTitle: string;
  btnOpenResults: string;
  btnOpenResultsTitle: string;

  setupTitle: string;
  setupSubHtml: string;
  closeLabel: string;
  participantsLabel: string;
  rewardsLabel: string;
  btnShuffle: string;
  btnSplitSpace: string;
  btnSplitSpaceTitle: string;
  btnClear: string;
  btnPadBlank: string;
  placeholderParticipants: string;
  placeholderRewards: string;
  pasteTwoColBanner: (count: number) => string;
  syncMinWarn: string;
  syncPerfect: (p: number, r: number) => string;
  syncTruncatedNote: (max: number) => string;
  syncNeedRewards: (diff: number) => string;
  syncNeedParticipants: (diff: number, nextIdx: number) => string;
  previewMore: (n: number) => string;
  optDensity: string;
  optSpeed: string;
  chkMystery: string;
  chkEvents: string;
  btnCancel: string;
  btnApplySetup: string;

  rosterDefaults: RosterDefaults;

  resultsTitle: string;
  filterAll: string;
  filterWinners: string;
  filterBlanks: string;
  searchPlaceholder: string;
  resultsPendingSub: (count: number) => string;
  resultsPendingEmptyHtml: string;
  resultsDoneSub: (done: number, total: number, winners: number, blanks: number) => string;
  resultsNoMatch: string;
  resultRowMeta: (startLane: number, endLane: number, turns: number) => string;
  twistBadge: string;
  btnCopyText: string;
  btnSaveCard: string;
  btnShareLink: string;
  btnRematch: string;

  eventTwistGate: (name: string) => string;
  eventBoost: (name: string) => string;
  eventSlow: (name: string) => string;
  eventPhotoFinish: (name: string) => string;
  eventFinishWin: (name: string, reward: string) => string;
  eventFinishBlank: (name: string, reward: string) => string;

  snackBoardReady: (count: number) => string;
  snackNewLadder: string;
  snackMysteryOn: string;
  snackMysteryOff: string;
  snackEventsOn: string;
  snackEventsOff: string;
  snackRematch: string;
  snackAllFinished: string;
  snackShareLoaded: string;
  snackCopiedResults: string;
  snackCopyFailed: string;
  snackNeedRaceFirst: string;
  snackCardShared: string;
  snackCardDownloaded: string;
  snackCardFailed: string;
  snackLinkCopied: string;
  snackLinkFailed: string;
  snackAlreadyEnoughRewards: string;

  shareTextTitle: string;
  shareTextSummary: (total: number, winners: number, blanks: number) => string;
  shareTextTwistTag: string;
  cardHeaderTitle: string;
  cardSummaryLine: (total: number, winners: number, blanks: number, dateStr: string) => string;

  presets: readonly PresetTemplate[];
}
