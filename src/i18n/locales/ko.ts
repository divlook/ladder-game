import type { TranslationDict } from '../types';

export const KO: TranslationDict = {
  htmlLang: 'ko',
  intlLocale: 'ko-KR',
  pageTitle: 'NEON LADDER · 사다리타기',
  metaDescription:
    'Three.js로 즐기는 3D 네온 아케이드 사다리타기 — PC·모바일 대량 복붙 입력, 전원 동시 레이스, 반전 이벤트, 결과 카드 공유',

  resetCamTitle: '카메라 전체 보기로 초기화',
  countPeople: (n) => `${n}명`,
  countItems: (n) => `${n}개`,
  btnSetup: '인원·보상',
  btnSetupTitle: '참가자·보상 대량 입력 및 설정',
  btnMystery: '가리기',
  btnMysteryTitle: '미스터리 커튼 (사다리 가리기)',
  btnEvents: '반전',
  btnEventsTitle: '부스터 & 반전 게이트 이벤트',
  btnMuteTitle: '효과음 켜기/끄기',
  btnShareTitle: '현재 참가자·사다리 링크 복사',
  btnLangTitle: '언어 변경 (한국어 / English / 日本語 / 中文)',

  adPreview: '광고 예시',
  stageHintHtml:
    '🎯 참가자를 누르면 <strong>1명씩 추적</strong> · <strong>전원 레이스</strong>로 동시 대결!',
  overviewChip: '🎥 전체',
  runnerStripAria: '참가자 빠른 선택 및 카메라 추적',
  playerBadgeTitle: (name) => `${name} (클릭하면 1명 출발 / 추적)`,

  btnRaceAll: '전원 레이스',
  btnRaceAgain: '다시 레이스',
  btnRacing: '레이스 중...',
  btnRaceNext: '1명 출발',
  btnRaceNextTitle: '다음 참가자 1명 추적 출발',
  btnShuffleLadder: '새 사다리',
  btnShuffleLadderTitle: '새 사다리 랜덤 생성',
  btnSpeedTitle: '진행 속도 변경',
  speedLabels: { dramatic: '긴장감', normal: '표준', turbo: '초고속' },
  densityLabels: { sparse: '적음', normal: '보통', dense: '복잡' },
  btnRevealAll: '즉시 공개',
  btnRevealAllTitle: '전체 결과 즉시 공개',
  btnOpenResults: '결과표',
  btnOpenResultsTitle: '결과표 & 공유',

  setupTitle: '✏️ 참가자 · 보상 간편 입력',
  setupSubHtml:
    '카톡·엑셀·메모장에서 그대로 복사 붙여넣기! <code>꽝x5</code>, <code>커피*2</code>, <code>상품권 3개</code> 자동 확장',
  closeLabel: '닫기',
  participantsLabel: '참가자',
  rewardsLabel: '보상 · 벌칙',
  btnShuffle: '🔀 섞기',
  btnSplitSpace: '공백 분리',
  btnSplitSpaceTitle: '띄어쓰기로 분리',
  btnClear: '비우기',
  btnPadBlank: '+ 꽝 채우기',
  placeholderParticipants:
    '한 줄에 한 명씩 또는 쉼표(,)·탭으로 붙여넣기\n예)\n김철수\n이영희\n박민수\n최지우\n(엑셀 2열 이름+보상 그대로 복붙 가능!)',
  placeholderRewards:
    '보상이나 벌칙 입력 (수량 문법 지원!)\n예)\n☕ 커피 쏘기 x2\n🍕 피자 (1)\n꽝 x5',
  pasteTwoColBanner: (count) =>
    `✨ 2열 표 데이터(${count}쌍)를 감지해 참가자·보상으로 자동 분리했어요!`,
  syncMinWarn: '⚠️ 최소 2명 이상 입력해 주세요. (적용 시 부족한 항목은 자동으로 채워집니다)',
  syncPerfect: (p, r) => `✅ 참가자 ${p}명 ↔ 보상 ${r}개 완벽 일치!`,
  syncTruncatedNote: (max) => ` (최대 ${max}명 제한 적용)`,
  syncNeedRewards: (diff) =>
    `⚡ 보상이 ${diff}개 적습니다 — "+ 꽝 채우기"를 누르거나 바로 적용하면 '꽝'으로 자동 채워져요.`,
  syncNeedParticipants: (diff, nextIdx) =>
    `⚡ 참가자가 ${diff}명 적습니다 — 적용 시 '참가자 ${nextIdx}..'으로 자동 채워져요.`,
  previewMore: (n) => `+${n}명 더`,
  optDensity: '사다리 복잡도',
  optSpeed: '진행 속도',
  chkMystery: '🔮 미스터리 가리기',
  chkEvents: '⚡ 부스터·반전 게이트',
  btnCancel: '취소',
  btnApplySetup: '⚡ 3D 사다리 적용하기',

  rosterDefaults: {
    participantPrefix: '참가자',
    blankFillLabel: '꽝',
    prizeFillLabel: '🎉 당첨',
  },

  resultsTitle: '🏆 사다리타기 결과',
  filterAll: '전체',
  filterWinners: '🏆 당첨만',
  filterBlanks: '통과·꽝',
  searchPlaceholder: '참가자·보상 검색...',
  resultsPendingSub: (count) => `아직 도착한 참가자가 없어요 (${count}명 대기 중)`,
  resultsPendingEmptyHtml:
    '🚀 <strong>전원 레이스</strong>나 <strong>즉시 공개</strong>를 눌러 결과를 확인해 보세요!',
  resultsDoneSub: (done, total, winners, blanks) =>
    `${done}/${total}명 완료 · 🏆 당첨 ${winners} · 통과·꽝 ${blanks}`,
  resultsNoMatch: '조건에 맞는 결과가 없어요.',
  resultRowMeta: (startLane, endLane, turns) =>
    `${startLane}번 레인 → ${endLane}번 도착 · 회전 ${turns}회`,
  twistBadge: '🌀 반전',
  btnCopyText: '📋 텍스트 복사',
  btnSaveCard: '🖼️ 결과 카드 저장',
  btnShareLink: '🔗 링크 공유',
  btnRematch: '🎲 새 사다리로 한 판 더!',

  eventTwistGate: (name) => `🌀 반전 게이트! ${name} 막판 경로 급변경!`,
  eventBoost: (name) => `⚡ 하이퍼 부스터! ${name} 가속!`,
  eventSlow: (name) => `🧊 중력 함정! ${name} 감속!`,
  eventPhotoFinish: (name) => `🔥 포토피니시! ${name} 결과 직전...`,
  eventFinishWin: (name, reward) => `🏆 ${name} ➜ ${reward}!`,
  eventFinishBlank: (name, reward) => `${name} ➜ ${reward}`,

  snackBoardReady: (count) => `⚡ ${count}명 3D 사다리 준비 완료!`,
  snackNewLadder: '🎲 새로운 3D 사다리를 생성했어요!',
  snackMysteryOn: '🔮 미스터리 가리기 ON — 출발하면 레이더로 공개됩니다!',
  snackMysteryOff: '👀 사다리 전체 공개!',
  snackEventsOn: '⚡ 부스터·중력함정·반전 게이트 ON!',
  snackEventsOff: '📏 클래식 순수 사다리 모드 ON',
  snackRematch: '🎲 같은 멤버로 새 사다리 준비 완료!',
  snackAllFinished: '🏁 모든 참가자 도착! 우측 하단 [🏆 결과표]에서 공유하세요!',
  snackShareLoaded: '🔗 공유된 사다리 세팅을 불러왔어요!',
  snackCopiedResults: '📋 결과를 클립보드에 복사했어요!',
  snackCopyFailed: '복사에 실패했어요.',
  snackNeedRaceFirst: '먼저 레이스를 진행하거나 즉시 공개를 눌러 주세요!',
  snackCardShared: '🖼️ 결과 카드를 공유했어요!',
  snackCardDownloaded: '🖼️ 네온 결과 카드 PNG를 저장했어요!',
  snackCardFailed: '이미지 생성에 실패했어요.',
  snackLinkCopied: '🔗 현재 참가자·보상·사다리 링크를 복사했어요!',
  snackLinkFailed: '링크 복사에 실패했어요.',
  snackAlreadyEnoughRewards: '이미 보상이 참가자 수 이상 채워져 있어요!',

  shareTextTitle: '⚡ NEON LADDER 사다리타기 결과',
  shareTextSummary: (total, winners, blanks) =>
    `총 ${total}명 참여 (당첨 ${winners} / 통과·꽝 ${blanks})`,
  shareTextTwistTag: ' 🌀반전!',
  cardHeaderTitle: '⚡ 사다리타기 최종 결과',
  cardSummaryLine: (total, winners, blanks, dateStr) =>
    `총 ${total}명  ·  당첨 ${winners}  ·  통과/꽝 ${blanks}  ·  ${dateStr}`,

  presets: [
    {
      id: 'coffee-bet',
      title: '☕ 커피 내기',
      subtitle: '4명 · 바로 시작',
      participants: '민수\n지연\n태현\n수진',
      rewards: '☕ 전원 커피 쏘기\n통과\n통과\n🥐 디저트 담당',
      density: 'normal',
      mysteryCurtain: false,
    },
    {
      id: 'lunch-menu',
      title: '🍱 점심 메뉴',
      subtitle: '6명 · 오늘 뭐 먹지',
      participants: 'A조\nB조\nC조\nD조\nE조\nF조',
      rewards: '🍜 라멘\n🍣 초밥\n🍔 수제버거\n🍲 김치찌개\n🍝 파스타\n🍛 돈까스',
      density: 'normal',
      mysteryCurtain: false,
    },
    {
      id: 'workshop-raffle',
      title: '🎁 팀 경품 추첨',
      subtitle: '12명 · 수량 문법 예시',
      participants:
        '김하늘, 이도윤, 박서연, 최시우, 정지우, 강민준, 조하윤, 윤서준, 장지호, 임채원, 한도현, 오예린',
      rewards:
        '꽝 x3\n☕ 스타벅스 기프티콘 x2\n🎧 에어팟\n꽝 x2\n🎁 백화점 상품권 x2\n☕ 스타벅스 기프티콘\n꽝',
      density: 'normal',
      mysteryCurtain: true,
    },
    {
      id: 'mega-party',
      title: '🔥 대규모 추첨',
      subtitle: '20명 · 대혼전 레이스',
      participants:
        '강철\n고은\n권혁\n김별\n나래\n노아\n다인\n도겸\n라온\n민재\n보람\n서아\n시온\n유진\n재원\n지안\n태오\n하린\n현우\n혜인',
      rewards:
        '꽝 x2\n☕ 커피 쿠폰 x2\n🍕 피자 세트\n꽝 x3\n👑 대상 (치킨 2마리)\n🍫 간식 박스 x2\n꽝 x2\n☕ 커피 쿠폰 x2\n꽝 x2\n🍕 피자 세트\n🍫 간식 박스\n꽝',
      density: 'dense',
      mysteryCurtain: true,
    },
  ],
};
