import type { TranslationDict } from '../types';

export const EN: TranslationDict = {
  htmlLang: 'en',
  intlLocale: 'en-US',
  pageTitle: 'NEON LADDER · 3D Ghost Leg',
  metaDescription:
    '3D Neon Arcade Ladder Game (Ghost Leg) powered by Three.js — bulk paste input, simultaneous races, plot-twist gates, and shareable result cards.',

  resetCamTitle: 'Reset camera to overview',
  countPeople: (n) => `${n}P`,
  countItems: (n) => `${n}`,
  btnSetup: 'Edit List',
  btnSetupTitle: 'Bulk paste players & rewards',
  btnMystery: 'Hide',
  btnMysteryTitle: 'Mystery Curtain (Hide Ladder)',
  btnEvents: 'Twists',
  btnEventsTitle: 'Boosters & Plot-Twist Gates',
  btnMuteTitle: 'Toggle Sound',
  btnShareTitle: 'Copy shareable setup link',
  btnLangTitle: 'Switch Language (한국어 / English / 日本語 / 中文)',

  adPreview: 'Sample ad',
  stageHintHtml:
    '🎯 Tap a player to <strong>chase solo</strong> · or hit <strong>Race All</strong>!',
  overviewChip: '🎥 All',
  runnerStripAria: 'Quick player focus and camera follow',
  playerBadgeTitle: (name) => `${name} (Tap to launch solo / follow)`,

  btnRaceAll: 'Race All',
  btnRaceAgain: 'Race Again',
  btnRacing: 'Racing...',
  btnRaceNext: 'Next Solo',
  btnRaceNextTitle: 'Launch next player with follow-cam',
  btnShuffleLadder: 'New Ladder',
  btnShuffleLadderTitle: 'Generate a fresh random ladder',
  btnSpeedTitle: 'Cycle race speed',
  speedLabels: { dramatic: 'Dramatic', normal: 'Normal', turbo: 'Turbo' },
  densityLabels: { sparse: 'Light', normal: 'Normal', dense: 'Dense' },
  btnRevealAll: 'Reveal',
  btnRevealAllTitle: 'Reveal all results immediately',
  btnOpenResults: 'Results',
  btnOpenResultsTitle: 'Results & Share',

  setupTitle: '✏️ Quick Players & Rewards Setup',
  setupSubHtml:
    'Paste from Slack, Excel, or Notes! Supports <code>Miss x5</code>, <code>Coffee*2</code>, <code>Gift (3)</code> auto-expansion',
  closeLabel: 'Close',
  participantsLabel: 'Players',
  rewardsLabel: 'Rewards / Outcomes',
  btnShuffle: '🔀 Shuffle',
  btnSplitSpace: 'Split Spaces',
  btnSplitSpaceTitle: 'Split by spaces',
  btnClear: 'Clear',
  btnPadBlank: '+ Fill Miss',
  placeholderParticipants:
    'One per line, or separated by commas / tabs\ne.g.\nAlex\nMaya\nLiam\nChloe\n(2-column Excel paste splits automatically!)',
  placeholderRewards:
    'Enter prizes or outcomes (multipliers supported!)\ne.g.\n☕ Buy Coffee x2\n🍕 Pizza (1)\nMiss x5',
  pasteTwoColBanner: (count) =>
    `✨ Detected 2-column table (${count} pairs) and split into Players & Rewards!`,
  syncMinWarn: '⚠️ Enter at least 2 entries (missing slots are auto-filled on apply).',
  syncPerfect: (p, r) => `✅ ${p} Players ↔ ${r} Rewards matched!`,
  syncTruncatedNote: (max) => ` (capped at ${max})`,
  syncNeedRewards: (diff) =>
    `⚡ ${diff} fewer rewards — click "+ Fill Miss" or apply to auto-fill with "Miss".`,
  syncNeedParticipants: (diff, nextIdx) =>
    `⚡ ${diff} fewer players — missing slots will auto-fill as "Player ${nextIdx}..".`,
  previewMore: (n) => `+${n} more`,
  optDensity: 'Ladder Density',
  optSpeed: 'Race Speed',
  chkMystery: '🔮 Mystery Curtain',
  chkEvents: '⚡ Boosters & Twist Gates',
  btnCancel: 'Cancel',
  btnApplySetup: '⚡ Apply 3D Ladder',

  rosterDefaults: {
    participantPrefix: 'Player',
    blankFillLabel: 'Miss',
    prizeFillLabel: '🎉 Win',
  },

  resultsTitle: '🏆 Ladder Results',
  filterAll: 'All',
  filterWinners: '🏆 Prizes',
  filterBlanks: 'Pass / Miss',
  searchPlaceholder: 'Search player or reward...',
  resultsPendingSub: (count) => `No finishers yet (${count} waiting)`,
  resultsPendingEmptyHtml:
    '🚀 Hit <strong>Race All</strong> or <strong>Reveal</strong> to see the results!',
  resultsDoneSub: (done, total, winners, blanks) =>
    `${done}/${total} finished · 🏆 Prizes ${winners} · Pass/Miss ${blanks}`,
  resultsNoMatch: 'No matching results found.',
  resultRowMeta: (startLane, endLane, turns) =>
    `Lane ${startLane} → Finish ${endLane} · ${turns} turns`,
  twistBadge: '🌀 Twist',
  btnCopyText: '📋 Copy Text',
  btnSaveCard: '🖼️ Save PNG Card',
  btnShareLink: '🔗 Share Link',
  btnRematch: '🎲 New Ladder Rematch!',

  eventTwistGate: (name) => `🌀 Plot Twist! ${name} rerouted last second!`,
  eventBoost: (name) => `⚡ Hyper Boost! ${name} surges ahead!`,
  eventSlow: (name) => `🧊 Gravity Trap! ${name} slowed down!`,
  eventPhotoFinish: (name) => `🔥 Photo Finish! ${name} approaching...`,
  eventFinishWin: (name, reward) => `🏆 ${name} ➜ ${reward}!`,
  eventFinishBlank: (name, reward) => `${name} ➜ ${reward}`,

  snackBoardReady: (count) => `⚡ 3D Ladder ready for ${count} players!`,
  snackNewLadder: '🎲 Generated a fresh 3D ladder!',
  snackMysteryOn: '🔮 Mystery Curtain ON — launches reveal via radar!',
  snackMysteryOff: '👀 Full ladder revealed!',
  snackEventsOn: '⚡ Boosters, Traps & Plot-Twist Gates ON!',
  snackEventsOff: '📏 Classic pure ladder mode ON',
  snackRematch: '🎲 Same roster, brand new ladder!',
  snackAllFinished: '🏁 Everyone finished! Open [🏆 Results] to share.',
  snackShareLoaded: '🔗 Loaded shared ladder setup!',
  snackCopiedResults: '📋 Results copied to clipboard!',
  snackCopyFailed: 'Failed to copy.',
  snackNeedRaceFirst: 'Run a race or click Reveal first!',
  snackCardShared: '🖼️ Shared result card!',
  snackCardDownloaded: '🖼️ Downloaded neon PNG result card!',
  snackCardFailed: 'Failed to generate image.',
  snackLinkCopied: '🔗 Setup & ladder link copied!',
  snackLinkFailed: 'Failed to copy link.',
  snackAlreadyEnoughRewards: 'Rewards already match or exceed players!',

  shareTextTitle: '⚡ NEON LADDER Results',
  shareTextSummary: (total, winners, blanks) =>
    `${total} Players (Prizes ${winners} / Pass·Miss ${blanks})`,
  shareTextTwistTag: ' 🌀Twist!',
  cardHeaderTitle: '⚡ Ladder Final Results',
  cardSummaryLine: (total, winners, blanks, dateStr) =>
    `${total} Players  ·  Prizes ${winners}  ·  Pass/Miss ${blanks}  ·  ${dateStr}`,

  presets: [
    {
      id: 'coffee-bet',
      title: '☕ Coffee Run',
      subtitle: '4P · Instant play',
      participants: 'Alex\nMaya\nLiam\nChloe',
      rewards: '☕ Buy Coffee\nSafe\nSafe\n🥐 Snacks Duty',
      density: 'normal',
      mysteryCurtain: false,
    },
    {
      id: 'lunch-menu',
      title: '🍱 Lunch Pick',
      subtitle: '6P · Team lunch',
      participants: 'Team A\nTeam B\nTeam C\nTeam D\nTeam E\nTeam F',
      rewards: '🍜 Ramen\n🍣 Sushi\n🍔 Burgers\n🌮 Tacos\n🍝 Pasta\n🍛 Curry',
      density: 'normal',
      mysteryCurtain: false,
    },
    {
      id: 'workshop-raffle',
      title: '🎁 Team Raffle',
      subtitle: '12P · Multiplier demo',
      participants:
        'Alex, Maya, Liam, Chloe, Noah, Emma, Lucas, Aria, Ethan, Mia, Owen, Zoe',
      rewards:
        'Miss x3\n☕ Coffee Card x2\n🎧 AirPods\nMiss x2\n🎁 Gift Card x2\n☕ Coffee Card\nMiss',
      density: 'normal',
      mysteryCurtain: true,
    },
    {
      id: 'mega-party',
      title: '🔥 Mega Draw',
      subtitle: '20P · Chaos race',
      participants:
        'Alex\nBella\nCaleb\nDana\nEli\nFiona\nGabe\nHana\nIvan\nJade\nKai\nLuna\nMilo\nNora\nOmar\nPia\nQuinn\nRuby\nSam\nTara',
      rewards:
        'Miss x2\n☕ Coffee x2\n🍕 Pizza Box\nMiss x3\n👑 Grand Prize\n🍫 Snack Box x2\nMiss x2\n☕ Coffee x2\nMiss x2\n🍕 Pizza Box\n🍫 Snack Box\nMiss',
      density: 'dense',
      mysteryCurtain: true,
    },
  ],
};
