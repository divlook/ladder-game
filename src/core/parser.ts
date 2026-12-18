import { getParticipantColor } from './colors';
import { MAX_LANES, MIN_LANES } from './constants';
import type { Participant, Reward, RosterDefaults } from './types';

interface ParseResult {
  items: string[];
  truncated: boolean;
}

interface TwoColumnPasteResult {
  isTwoColumn: boolean;
  left: string[];
  right: string[];
}

const BLANK_EXACT = new Set([
  '꽝',
  '통과',
  '없음',
  '패스',
  '다음기회',
  '다음 기회에',
  '빈칸',
  'x',
  '-',
  'pass',
  'none',
  'miss',
  'empty',
  'blank',
  'lose',
  'safe',
  'nothing',
  'boom',
  'はずれ',
  'ハズレ',
  '外れ',
  'セーフ',
  'パス',
  'なし',
  '無し',
  '谢谢参与',
  '空',
  '无',
  '跳过',
  '安全',
  '未中奖',
  '再接再厉',
]);

const BLANK_PREFIXES = [
  '꽝',
  '통과',
  'はずれ',
  'ハズレ',
  'セーフ',
  '谢谢参与',
  'miss ',
  'pass ',
  'safe ',
  'blank ',
];

const LEFT_HEADERS = new Set([
  '이름',
  '참가자',
  'name',
  'player',
  'member',
  '名前',
  '参加者',
  'メンバー',
  '姓名',
  '参与者',
  '名单',
]);

const RIGHT_HEADERS = new Set([
  '보상',
  '결과',
  '상품',
  '벌칙',
  'reward',
  'prize',
  'result',
  'outcome',
  '賞品',
  '景品',
  '結果',
  '奖品',
  '奖励',
  '结果',
]);

function stripOuterQuotes(text: string): string {
  // Strip outer quotes produced by CSV/spreadsheet copy.
  if (
    text.length >= 2 &&
    ((text.startsWith('"') && text.endsWith('"')) ||
      (text.startsWith("'") && text.endsWith("'")))
  ) {
    return text.slice(1, -1).trim();
  }
  return text;
}

function cleanItemToken(raw: string): string {
  let text = stripOuterQuotes(raw.trim());
  text = text.replace(/^[•·▪▫‣◦\-*+]+\s+/, '');
  text = text.replace(/^(?:\[\d+\]|\(\d+\)|\d+[.)])\s+/, '');
  return stripOuterQuotes(text.trim());
}

function expandMultiplier(token: string): { label: string; count: number } {
  const multMatch = token.match(/^(.+?)(?:\s+[xX]|(?<![A-Za-z0-9])[xX]|[×*])\s*(\d+)\s*$/);
  if (multMatch?.[1] && multMatch[2]) {
    const label = multMatch[1].trim();
    const count = parseInt(multMatch[2], 10);
    if (label.length > 0 && count > 0) return { label, count };
  }

  const parenMatch = token.match(/^(.+?)\s*\(\s*(\d+)\s*\)\s*$/);
  if (parenMatch?.[1] && parenMatch[2]) {
    const label = parenMatch[1].trim();
    const count = parseInt(parenMatch[2], 10);
    if (label.length > 0 && count >= 1 && count <= MAX_LANES) {
      return { label, count };
    }
  }

  const cjkCounterMatch = token.match(
    /^(.+?)\s+(\d+)\s*(?:개|명|잔|장|회|번|個|人|本|枚|回|个|份|张|次)$/,
  );
  if (cjkCounterMatch?.[1] && cjkCounterMatch[2]) {
    const label = cjkCounterMatch[1].trim();
    const count = parseInt(cjkCounterMatch[2], 10);
    if (label.length > 0 && count >= 1) return { label, count };
  }

  return { label: token, count: 1 };
}

export function parseBulkItems(rawInput: string, maxItems = MAX_LANES): ParseResult {
  if (!rawInput.trim()) {
    return { items: [], truncated: false };
  }

  const lines = rawInput.replace(/\r\n?/g, '\n').split('\n');
  const rawTokens: string[] = [];

  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;
    for (const seg of trimmedLine.split(/[\t,，、;]+/)) {
      const cleaned = cleanItemToken(seg);
      if (cleaned) rawTokens.push(cleaned);
    }
  }

  const expanded: string[] = [];
  let truncated = false;

  for (const token of rawTokens) {
    const { label, count } = expandMultiplier(token);
    const remaining = maxItems - expanded.length;
    if (count > remaining) truncated = true;
    const toAdd = Math.min(count, remaining);
    for (let i = 0; i < toAdd; i++) {
      expanded.push(label);
    }
  }

  return { items: expanded, truncated };
}

export function detectTwoColumnPaste(rawInput: string): TwoColumnPasteResult {
  const lines = rawInput
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { isTwoColumn: false, left: [], right: [] };
  }

  const left: string[] = [];
  const right: string[] = [];

  for (const line of lines) {
    const cols = line.split('\t').map((cell) => cleanItemToken(cell));
    if (cols.length !== 2 || !cols[0] || !cols[1]) {
      return { isTwoColumn: false, left: [], right: [] };
    }
    left.push(cols[0]);
    right.push(cols[1]);
  }

  const firstL = left[0]!.toLowerCase();
  const firstR = right[0]!.toLowerCase();
  if (LEFT_HEADERS.has(firstL) && RIGHT_HEADERS.has(firstR)) {
    left.shift();
    right.shift();
  }

  return { isTwoColumn: true, left, right };
}

export function isBlankRewardLabel(label: string): boolean {
  const normalized = label
    .trim()
    .toLowerCase()
    .replace(/(?:💨|😢|😭|🙅‍♂️|🙅‍♀️|❌|⭕|[!~。.,])+/gu, '')
    .trim();
  if (!normalized) return true;
  if (BLANK_EXACT.has(normalized)) return true;
  return BLANK_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

export function buildRosterFromItems(
  participantNames: readonly string[],
  rewardLabels: readonly string[],
  defaults: RosterDefaults,
): { participants: Participant[]; rewards: Reward[] } {
  const rawP = [...participantNames];
  const rawR = [...rewardLabels];
  const targetCount = Math.max(MIN_LANES, rawP.length, rawR.length);

  while (rawP.length < targetCount) {
    rawP.push(`${defaults.participantPrefix} ${rawP.length + 1}`);
  }
  while (rawR.length < targetCount) {
    rawR.push(rawR.length === 0 ? defaults.prizeFillLabel : defaults.blankFillLabel);
  }

  const participants: Participant[] = rawP.map((name, idx) => {
    const { color, accentHex } = getParticipantColor(idx);
    return { id: idx, name, color, accentHex };
  });

  const rewards: Reward[] = rawR.map((label, idx) => ({
    id: idx,
    label,
    isBlank: isBlankRewardLabel(label),
  }));

  return { participants, rewards };
}

export function buildBalancedRoster(
  participantsInput: string,
  rewardsInput: string,
  defaults: RosterDefaults,
): { participants: Participant[]; rewards: Reward[] } {
  const parsedP = parseBulkItems(participantsInput, MAX_LANES);
  const parsedR = parseBulkItems(rewardsInput, MAX_LANES);
  return buildRosterFromItems(parsedP.items, parsedR.items, defaults);
}
