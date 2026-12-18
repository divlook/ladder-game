import type { RaceResult } from './types';

export function partitionResults(results: readonly RaceResult[]): {
  winners: RaceResult[];
  blanks: RaceResult[];
  ordered: RaceResult[];
} {
  const winners: RaceResult[] = [];
  const blanks: RaceResult[] = [];
  for (const item of results) {
    if (item.reward.isBlank) blanks.push(item);
    else winners.push(item);
  }
  return { winners, blanks, ordered: [...winners, ...blanks] };
}

export function formatResultsAsText(
  results: readonly RaceResult[],
  labels: {
    title: string;
    summary: (total: number, winners: number, blanks: number) => string;
    twistTag: string;
  },
): string {
  const { winners, blanks, ordered } = partitionResults(results);
  const lines: string[] = [
    labels.title,
    labels.summary(results.length, winners.length, blanks.length),
    '────────────────────',
  ];

  for (const item of ordered) {
    const icon = item.reward.isBlank ? '▫️' : '🏆';
    const twistTag = item.hitTwist ? labels.twistTag : '';
    lines.push(`${icon} ${item.participant.name}  ➜  ${item.reward.label}${twistTag}`);
  }

  return lines.join('\n');
}
