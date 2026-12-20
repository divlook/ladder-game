import type { TranslationDict } from '../types';

export const JA: TranslationDict = {
  htmlLang: 'ja',
  intlLocale: 'ja-JP',
  pageTitle: 'NEON LADDER · あみだくじ',
  metaDescription:
    'Three.jsで楽しむ3Dネオンアーケードあみだくじ — 大量コピペ入力、全員同時レース、どんでん返しギミック、結果カード共有対応',

  resetCamTitle: 'カメラを全体表示にリセット',
  countPeople: (n) => `${n}人`,
  countItems: (n) => `${n}個`,
  btnSetup: 'メンバー・賞品',
  btnSetupTitle: '参加者と賞品を一括入力・設定',
  btnMystery: '隠す',
  btnMysteryTitle: 'ミステリーカーテン（あみだを隠す）',
  btnEvents: '逆転',
  btnEventsTitle: 'ブースター＆逆転ゲートイベント',
  btnMuteTitle: '効果音のオン/オフ',
  btnShareTitle: '現在の設定リンクをコピー',
  btnLangTitle: '言語切替 (한국어 / English / 日本語 / 中文)',

  adPreview: '広告例',
  stageHintHtml:
    '🎯 参加者をタップで<strong>1人ずつ追跡</strong> · <strong>全員レース</strong>で一斉スタート！',
  overviewChip: '🎥 全体',
  runnerStripAria: '参加者のクイック選択とカメラ追跡',
  playerBadgeTitle: (name) => `${name}（タップで1人スタート / 追跡）`,

  btnRaceAll: '全員レース',
  btnRaceAgain: 'もう一回',
  btnRacing: 'レース中...',
  btnRaceNext: '1人スタート',
  btnRaceNextTitle: '次の1人を追跡カメラでスタート',
  btnShuffleLadder: '作り直す',
  btnShuffleLadderTitle: '新しいあみだくじをランダム生成',
  btnSpeedTitle: 'レース速度を切替',
  speedLabels: { dramatic: 'スリル', normal: '標準', turbo: '超高速' },
  densityLabels: { sparse: '少なめ', normal: '標準', dense: '複雑' },
  btnRevealAll: '一発公開',
  btnRevealAllTitle: 'すべての結果をすぐに表示',
  btnOpenResults: '結果一覧',
  btnOpenResultsTitle: '結果一覧＆シェア',

  setupTitle: '✏️ 参加者・賞品かんたん入力',
  setupSubHtml:
    'LINE・Excel・メモからそのままコピペ！<code>はずれx5</code>、<code>コーヒー*2</code>、<code>ギフト 3個</code> 自動展開',
  closeLabel: '閉じる',
  participantsLabel: '参加者',
  rewardsLabel: '賞品・罰ゲーム',
  btnShuffle: '🔀 シャッフル',
  btnSplitSpace: '空白で分割',
  btnSplitSpaceTitle: 'スペース区切りを改行に分割',
  btnClear: 'クリア',
  btnPadBlank: '+ はずれ補充',
  placeholderParticipants:
    '1行に1人、またはカンマ・タブ区切りで貼り付け\n例)\nハルト\nユイ\nソウタ\nアオイ\n（Excelの2列コピーは自動で振り分け！）',
  placeholderRewards:
    '賞品や罰ゲームを入力（数量指定OK！）\n例)\n☕ コーヒーおごり x2\n🍕 ピザ (1)\nはずれ x5',
  pasteTwoColBanner: (count) =>
    `✨ 2列の表データ（${count}件）を検出し、参加者と賞品に自動分割しました！`,
  syncMinWarn: '⚠️ 2人以上入力してください（不足分は適用時に自動補完されます）',
  syncPerfect: (p, r) => `✅ 参加者 ${p}人 ↔ 賞品 ${r}個 ぴったり一致！`,
  syncTruncatedNote: (max) => `（最大${max}人まで）`,
  syncNeedRewards: (diff) =>
    `⚡ 賞品が${diff}個足りません —「+ はずれ補充」またはそのまま適用で「はずれ」が自動追加されます。`,
  syncNeedParticipants: (diff, nextIdx) =>
    `⚡ 参加者が${diff}人足りません — 適用時に「参加者 ${nextIdx}..」が自動追加されます。`,
  previewMore: (n) => `他 +${n}人`,
  optDensity: 'あみだの複雑さ',
  optSpeed: 'レース速度',
  chkMystery: '🔮 ミステリーカーテン',
  chkEvents: '⚡ ブースター・逆転ゲート',
  btnCancel: 'キャンセル',
  btnApplySetup: '⚡ 3Dあみだを作成',

  rosterDefaults: {
    participantPrefix: '参加者',
    blankFillLabel: 'はずれ',
    prizeFillLabel: '🎉 当たり',
  },

  resultsTitle: '🏆 あみだくじ結果',
  filterAll: 'すべて',
  filterWinners: '🏆 当たりのみ',
  filterBlanks: 'セーフ・はずれ',
  searchPlaceholder: '名前・賞品で検索...',
  resultsPendingSub: (count) => `まだゴールしていません（${count}人待機中）`,
  resultsPendingEmptyHtml:
    '🚀 <strong>全員レース</strong>または<strong>一発公開</strong>で結果を確認しましょう！',
  resultsDoneSub: (done, total, winners, blanks) =>
    `${done}/${total}人完了 · 🏆 当たり ${winners} · セーフ・はずれ ${blanks}`,
  resultsNoMatch: '一致する結果がありません。',
  resultRowMeta: (startLane, endLane, turns) =>
    `${startLane}番スタート → ${endLane}番ゴール · 曲がり ${turns}回`,
  twistBadge: '🌀 逆転',
  btnCopyText: '📋 テキストコピー',
  btnSaveCard: '🖼️ 結果画像保存',
  btnShareLink: '🔗 リンク共有',
  btnRematch: '🎲 同じメンバーでもう1回！',

  eventTwistGate: (name) => `🌀 逆転ゲート発動！${name} まさかの進路変更！`,
  eventBoost: (name) => `⚡ ハイパーブースト！${name} 加速！`,
  eventSlow: (name) => `🧊 重力トラップ！${name} 減速！`,
  eventPhotoFinish: (name) => `🔥 フォトフィニッシュ！${name} まもなくゴール...`,
  eventFinishWin: (name, reward) => `🏆 ${name} ➜ ${reward}！`,
  eventFinishBlank: (name, reward) => `${name} ➜ ${reward}`,

  snackBoardReady: (count) => `⚡ ${count}人用の3Dあみだくじ準備完了！`,
  snackNewLadder: '🎲 新しい3Dあみだくじを作成しました！',
  snackMysteryOn: '🔮 ミステリーカーテンON — スタート後にレーダーで公開！',
  snackMysteryOff: '👀 あみだくじを全体公開！',
  snackEventsOn: '⚡ ブースター・トラップ・逆転ゲートON！',
  snackEventsOff: '📏 クラシックあみだモードON',
  snackRematch: '🎲 同じメンバーで新しいあみだを作成！',
  snackAllFinished: '🏁 全員ゴール！右下の[🏆 結果一覧]からシェアできます。',
  snackShareLoaded: '🔗 共有されたあみだ設定を読み込みました！',
  snackCopiedResults: '📋 結果をクリップボードにコピーしました！',
  snackCopyFailed: 'コピーに失敗しました。',
  snackNeedRaceFirst: '先にレースを実行するか「一発公開」を押してください！',
  snackCardShared: '🖼️ 結果カードをシェアしました！',
  snackCardDownloaded: '🖼️ ネオン結果カードPNGを保存しました！',
  snackCardFailed: '画像の生成に失敗しました。',
  snackLinkCopied: '🔗 メンバー・賞品・あみだリンクをコピーしました！',
  snackLinkFailed: 'リンクのコピーに失敗しました。',
  snackAlreadyEnoughRewards: 'すでに賞品が参加者数以上あります！',

  shareTextTitle: '⚡ NEON LADDER あみだくじ結果',
  shareTextSummary: (total, winners, blanks) =>
    `計${total}人参加（当たり ${winners} / セーフ・はずれ ${blanks}）`,
  shareTextTwistTag: ' 🌀逆転!',
  cardHeaderTitle: '⚡ あみだくじ最終結果',
  cardSummaryLine: (total, winners, blanks, dateStr) =>
    `計${total}人  ·  当たり ${winners}  ·  はずれ ${blanks}  ·  ${dateStr}`,

  presets: [
    {
      id: 'coffee-bet',
      title: '☕ コーヒーおごり',
      subtitle: '4人 · すぐ開始',
      participants: 'ハルト\nユイ\nソウタ\nアオイ',
      rewards: '☕ 全員分コーヒー\nセーフ\nセーフ\n🥐 スイーツ担当',
      density: 'normal',
      mysteryCurtain: false,
    },
    {
      id: 'lunch-menu',
      title: '🍱 ランチ決め',
      subtitle: '6人 · 今日なに食べる',
      participants: 'A班\nB班\nC班\nD班\nE班\nF班',
      rewards: '🍜 ラーメン\n🍣 お寿司\n🍔 ハンバーガー\n🍛 カレー\n🍝 パスタ\n🍱 定食',
      density: 'normal',
      mysteryCurtain: false,
    },
    {
      id: 'workshop-raffle',
      title: '🎁 景品抽選会',
      subtitle: '12人 · 数量指定の例',
      participants:
        'ハルト, ユイ, ソウタ, アオイ, レン, ヒナ, ミナト, メイ, イツキ, リコ, ユウト, サクラ',
      rewards:
        'はずれ x3\n☕ カフェギフト x2\n🎧 AirPods\nはずれ x2\n🎁 商品券 x2\n☕ カフェギフト\nはずれ',
      density: 'normal',
      mysteryCurtain: true,
    },
    {
      id: 'mega-party',
      title: '🔥 大人数抽選',
      subtitle: '20人 · 大混戦レース',
      participants:
        'アキラ\nイオリ\nウミ\nエマ\nオウタ\nカエデ\nキョウ\nクミ\nケン\nコハル\nサヤ\nシオン\nスズ\nセナ\nソラ\nタクミ\nチヒロ\nツバサ\nナオ\nハナ',
      rewards:
        'はずれ x2\n☕ コーヒー券 x2\n🍕 ピザセット\nはずれ x3\n👑 特賞（豪華ディナー）\n🍫 お菓子BOX x2\nはずれ x2\n☕ コーヒー券 x2\nはずれ x2\n🍕 ピザセット\n🍫 お菓子BOX\nはずれ',
      density: 'dense',
      mysteryCurtain: true,
    },
  ],
};
