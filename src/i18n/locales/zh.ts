import type { TranslationDict } from '../types';

export const ZH: TranslationDict = {
  htmlLang: 'zh-CN',
  intlLocale: 'zh-CN',
  pageTitle: 'NEON LADDER · 3D 爬梯抽签',
  metaDescription:
    '基于 Three.js 打造的 3D 霓虹街机爬梯抽签（鬼脚图）— 支持批量粘贴、全员竞速、反转机关与结果卡片分享',

  resetCamTitle: '重置视角到全景',
  countPeople: (n) => `${n}人`,
  countItems: (n) => `${n}项`,
  btnSetup: '名单·奖品',
  btnSetupTitle: '批量粘贴参与者与奖品',
  btnMystery: '遮挡',
  btnMysteryTitle: '神秘遮罩（隐藏梯子）',
  btnEvents: '反转',
  btnEventsTitle: '加速与隐藏反转机关',
  btnMuteTitle: '开关音效',
  btnShareTitle: '复制当前配置分享链接',
  btnLangTitle: '切换语言 (한국어 / English / 日本語 / 中文)',

  adPreview: '广告示例',
  stageHintHtml:
    '🎯 点击参与者<strong>单人追踪</strong> · 点击<strong>全员竞速</strong>同时开跑！',
  overviewChip: '🎥 全景',
  runnerStripAria: '快速选择参与者与视角追踪',
  playerBadgeTitle: (name) => `${name}（点击单人出发 / 追踪）`,

  btnRaceAll: '全员竞速',
  btnRaceAgain: '再来一局',
  btnRacing: '竞速中...',
  btnRaceNext: '单人出发',
  btnRaceNextTitle: '下一位参与者追踪出发',
  btnShuffleLadder: '换新梯子',
  btnShuffleLadderTitle: '随机生成新的爬梯',
  btnSpeedTitle: '切换速度',
  speedLabels: { dramatic: '悬念', normal: '标准', turbo: '极速' },
  densityLabels: { sparse: '简单', normal: '标准', dense: '复杂' },
  btnRevealAll: '立即揭晓',
  btnRevealAllTitle: '立即显示全部结果',
  btnOpenResults: '结果榜',
  btnOpenResultsTitle: '结果榜与分享',

  setupTitle: '✏️ 参与者 · 奖品批量输入',
  setupSubHtml:
    '直接从微信、Excel、备忘录复制粘贴！支持 <code>谢谢参与x5</code>、<code>咖啡*2</code>、<code>礼券 3个</code> 自动展开',
  closeLabel: '关闭',
  participantsLabel: '参与者',
  rewardsLabel: '奖品 · 惩罚',
  btnShuffle: '🔀 打乱',
  btnSplitSpace: '按空格拆分',
  btnSplitSpaceTitle: '按空格拆分为多行',
  btnClear: '清空',
  btnPadBlank: '+ 补满空项',
  placeholderParticipants:
    '每行一人，或用逗号、Tab 粘贴\n例)\n小明\n小红\n阿杰\n思思\n（支持直接粘贴 Excel 两列姓名+奖品！）',
  placeholderRewards:
    '输入奖品或惩罚（支持数量语法！）\n例)\n☕ 请喝咖啡 x2\n🍕 披萨 (1)\n谢谢参与 x5',
  pasteTwoColBanner: (count) =>
    `✨ 检测到两列表格数据（${count}组），已自动拆分至参与者与奖品！`,
  syncMinWarn: '⚠️ 请至少输入 2 项（应用时不足项会自动补齐）',
  syncPerfect: (p, r) => `✅ 参与者 ${p}人 ↔ 奖品 ${r}项 完美匹配！`,
  syncTruncatedNote: (max) => `（最多支持 ${max} 人）`,
  syncNeedRewards: (diff) =>
    `⚡ 奖品少 ${diff} 项 — 点击“+ 补满空项”或直接应用将自动补齐为“谢谢参与”。`,
  syncNeedParticipants: (diff, nextIdx) =>
    `⚡ 参与者少 ${diff} 人 — 应用时将自动补齐为“参与者 ${nextIdx}..”。`,
  previewMore: (n) => `+${n}人`,
  optDensity: '梯子复杂度',
  optSpeed: '竞速速度',
  chkMystery: '🔮 神秘遮罩',
  chkEvents: '⚡ 加速与反转机关',
  btnCancel: '取消',
  btnApplySetup: '⚡ 生成 3D 爬梯',

  rosterDefaults: {
    participantPrefix: '参与者',
    blankFillLabel: '谢谢参与',
    prizeFillLabel: '🎉 中奖',
  },

  resultsTitle: '🏆 爬梯抽签结果',
  filterAll: '全部',
  filterWinners: '🏆 仅中奖',
  filterBlanks: '安全·空项',
  searchPlaceholder: '搜索参与者或奖品...',
  resultsPendingSub: (count) => `尚未到达终点（${count}人等待中）`,
  resultsPendingEmptyHtml:
    '🚀 点击<strong>全员竞速</strong>或<strong>立即揭晓</strong>查看结果！',
  resultsDoneSub: (done, total, winners, blanks) =>
    `已完成 ${done}/${total}人 · 🏆 中奖 ${winners} · 空项 ${blanks}`,
  resultsNoMatch: '没有找到匹配的结果。',
  resultRowMeta: (startLane, endLane, turns) =>
    `第${startLane}道 → 第${endLane}终点 · 转弯 ${turns}次`,
  twistBadge: '🌀 反转',
  btnCopyText: '📋 复制文本',
  btnSaveCard: '🖼️ 保存结果卡',
  btnShareLink: '🔗 分享链接',
  btnRematch: '🎲 原班人马再来一局！',

  eventTwistGate: (name) => `🌀 反转机关触发！${name} 临门变道！`,
  eventBoost: (name) => `⚡ 超级加速！${name} 冲刺领先！`,
  eventSlow: (name) => `🧊 重力陷阱！${name} 减速了！`,
  eventPhotoFinish: (name) => `🔥 冲线悬念！${name} 即将揭晓...`,
  eventFinishWin: (name, reward) => `🏆 ${name} ➜ ${reward}！`,
  eventFinishBlank: (name, reward) => `${name} ➜ ${reward}`,

  snackBoardReady: (count) => `⚡ ${count}人 3D 爬梯已准备就绪！`,
  snackNewLadder: '🎲 已生成全新的 3D 爬梯！',
  snackMysteryOn: '🔮 神秘遮罩已开启 — 出发后雷达实时揭晓！',
  snackMysteryOff: '👀 梯子路径已全部显示！',
  snackEventsOn: '⚡ 加速、陷阱与反转机关已开启！',
  snackEventsOff: '📏 经典纯粹爬梯模式已开启',
  snackRematch: '🎲 原班人马新梯子已就绪！',
  snackAllFinished: '🏁 全员到达！点击右下角 [🏆 结果榜] 即可分享。',
  snackShareLoaded: '🔗 已加载分享的爬梯配置！',
  snackCopiedResults: '📋 结果已复制到剪贴板！',
  snackCopyFailed: '复制失败。',
  snackNeedRaceFirst: '请先开始竞速或点击“立即揭晓”！',
  snackCardShared: '🖼️ 结果卡片已分享！',
  snackCardDownloaded: '🖼️ 已保存霓虹结果卡片 PNG！',
  snackCardFailed: '图片生成失败。',
  snackLinkCopied: '🔗 当前名单与爬梯链接已复制！',
  snackLinkFailed: '链接复制失败。',
  snackAlreadyEnoughRewards: '奖品数量已经达到或超过人数了！',

  shareTextTitle: '⚡ NEON LADDER 爬梯抽签结果',
  shareTextSummary: (total, winners, blanks) =>
    `共 ${total} 人参与（中奖 ${winners} / 空项 ${blanks}）`,
  shareTextTwistTag: ' 🌀反转!',
  cardHeaderTitle: '⚡ 爬梯抽签最终结果',
  cardSummaryLine: (total, winners, blanks, dateStr) =>
    `共 ${total}人  ·  中奖 ${winners}  ·  空项 ${blanks}  ·  ${dateStr}`,

  presets: [
    {
      id: 'coffee-bet',
      title: '☕ 请喝咖啡',
      subtitle: '4人 · 马上开始',
      participants: '小明\n小红\n阿杰\n思思',
      rewards: '☕ 请全员喝咖啡\n安全\n安全\n🥐 买甜点',
      density: 'normal',
      mysteryCurtain: false,
    },
    {
      id: 'lunch-menu',
      title: '🍱 午餐吃什么',
      subtitle: '6人 · 每日难题',
      participants: 'A组\nB组\nC组\nD组\nE组\nF组',
      rewards: '🍜 拉面\n🍣 寿司\n🍔 汉堡\n🍲 火锅\n🍝 意面\n🍛 咖喱饭',
      density: 'normal',
      mysteryCurtain: false,
    },
    {
      id: 'workshop-raffle',
      title: '🎁 团队抽奖',
      subtitle: '12人 · 数量语法示例',
      participants:
        '子涵, 宇轩, 梓萱, 浩然, 诗涵, 俊熙, 欣怡, 铭轩, 语桐, 晨曦, 嘉豪, 可馨',
      rewards:
        '谢谢参与 x3\n☕ 咖啡券 x2\n🎧 AirPods\n谢谢参与 x2\n🎁 购物卡 x2\n☕ 咖啡券\n谢谢参与',
      density: 'normal',
      mysteryCurtain: true,
    },
    {
      id: 'mega-party',
      title: '🔥 大型抽奖',
      subtitle: '20人 · 混战竞速',
      participants:
        '阿林\n白露\n晨光\n朵朵\n飞扬\n果果\n海蓝\n佳琪\n凯文\n乐乐\n米粒\n暖暖\n欧阳\n七七\n瑞雪\n思远\n天天\n薇薇\n小宇\n悠悠',
      rewards:
        '谢谢参与 x2\n☕ 咖啡券 x2\n🍕 披萨套餐\n谢谢参与 x3\n👑 特等奖\n🍫 零食大礼包 x2\n谢谢参与 x2\n☕ 咖啡券 x2\n谢谢参与 x2\n🍕 披萨套餐\n🍫 零食大礼包\n谢谢参与',
      density: 'dense',
      mysteryCurtain: true,
    },
  ],
};
