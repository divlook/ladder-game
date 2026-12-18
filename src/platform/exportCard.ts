import { formatResultsAsText, partitionResults } from '../core/results';
import type { Locale, RaceResult } from '../core/types';
import { getDict } from '../i18n';

export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback for browsers rejecting async clipboard API without focus permission.
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

export function formatLocalizedResultsText(
  results: readonly RaceResult[],
  locale: Locale,
): string {
  const t = getDict(locale);
  return formatResultsAsText(results, {
    title: t.shareTextTitle,
    summary: t.shareTextSummary,
    twistTag: t.shareTextTwistTag,
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const chars = Array.from(text);
  while (chars.length > 1 && ctx.measureText(`${chars.join('')}…`).width > maxWidth) {
    chars.pop();
  }
  return `${chars.join('')}…`;
}

function resolveCanvasFontStack(): string {
  const cssFont =
    typeof document !== 'undefined'
      ? getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim()
      : '';
  return (
    cssFont ||
    '"Pretendard", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Hiragino Sans", "PingFang SC", "Noto Sans KR", sans-serif'
  );
}

async function renderResultCardBlob(
  results: readonly RaceResult[],
  locale: Locale,
): Promise<Blob | null> {
  const t = getDict(locale);
  const { winners, blanks, ordered } = partitionResults(results);

  const cols = ordered.length > 12 ? 2 : 1;
  const rowsPerCol = Math.ceil(ordered.length / cols);

  const width = cols === 2 ? 1240 : 860;
  const headerHeight = 165;
  const rowHeight = 68;
  const bottomPadding = 38;
  const paddingX = 48;
  const gapX = 24;
  const height = headerHeight + rowsPerCol * rowHeight + bottomPadding;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#070914');
  bg.addColorStop(0.5, '#0D1026');
  bg.addColorStop(1, '#140B24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(0, 245, 255, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const topGrad = ctx.createLinearGradient(0, 0, width, 0);
  topGrad.addColorStop(0, '#00F5FF');
  topGrad.addColorStop(0.5, '#B84DFF');
  topGrad.addColorStop(1, '#FF2E93');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, width, 6);

  const fontStack = resolveCanvasFontStack();
  ctx.fillStyle = '#00F5FF';
  ctx.font = `800 18px ${fontStack}`;
  ctx.fillText('NEON LADDER', paddingX, 56);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 40px ${fontStack}`;
  ctx.fillText(t.cardHeaderTitle, paddingX, 106);

  const nowStr = new Date().toLocaleString(t.intlLocale, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = `600 18px ${fontStack}`;
  ctx.fillText(
    t.cardSummaryLine(results.length, winners.length, blanks.length, nowStr),
    paddingX,
    140,
  );

  const colWidth =
    cols === 2 ? (width - paddingX * 2 - gapX) / 2 : width - paddingX * 2;

  ordered.forEach((item, idx) => {
    const colIdx = Math.floor(idx / rowsPerCol);
    const rowIdx = idx % rowsPerCol;
    const x = paddingX + colIdx * (colWidth + gapX);
    const y = headerHeight + rowIdx * rowHeight;
    const cardH = rowHeight - 10;

    drawRoundedRect(ctx, x, y, colWidth, cardH, 14);
    ctx.fillStyle = item.reward.isBlank
      ? 'rgba(255, 255, 255, 0.035)'
      : 'rgba(18, 28, 56, 0.85)';
    ctx.fill();

    ctx.lineWidth = item.reward.isBlank ? 1 : 1.75;
    ctx.strokeStyle = item.reward.isBlank
      ? 'rgba(255, 255, 255, 0.08)'
      : `${item.participant.color}99`;
    ctx.stroke();

    drawRoundedRect(ctx, x + 8, y + 10, 6, cardH - 20, 3);
    ctx.fillStyle = item.participant.color;
    ctx.fill();

    ctx.fillStyle = '#F8FAFF';
    ctx.font = `700 22px ${fontStack}`;
    ctx.fillText(
      truncateText(ctx, item.participant.name, colWidth * 0.42),
      x + 28,
      y + cardH / 2 + 8,
    );

    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = `700 18px ${fontStack}`;
    ctx.fillText('→', x + colWidth * 0.48, y + cardH / 2 + 7);

    ctx.textAlign = 'right';
    ctx.fillStyle = item.reward.isBlank ? 'rgba(220, 226, 255, 0.45)' : '#FFE600';
    ctx.font = `${item.reward.isBlank ? '600' : '800'} 22px ${fontStack}`;
    const rewardPrefix = item.reward.isBlank ? '' : '🏆 ';
    ctx.fillText(
      truncateText(ctx, `${rewardPrefix}${item.reward.label}`, colWidth * 0.44),
      x + colWidth - 22,
      y + cardH / 2 + 8,
    );
    ctx.textAlign = 'left';
  });

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function downloadOrShareResultCard(
  results: readonly RaceResult[],
  locale: Locale,
): Promise<'shared' | 'downloaded' | 'cancelled' | 'failed'> {
  const blob = await renderResultCardBlob(results, locale);
  if (!blob) return 'failed';

  const t = getDict(locale);
  const file = new File([blob], 'neon-ladder-result.png', { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: t.pageTitle,
        text: formatLocalizedResultsText(results, locale),
        files: [file],
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `neon-ladder-result-${Date.now()}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
