import { partitionResults } from '../core/results';
import type { Locale, RaceResult } from '../core/types';
import { getDict } from '../i18n';
import {
  copyToClipboard,
  downloadOrShareResultCard,
  formatLocalizedResultsText,
} from '../platform/exportCard';
import { bindModalDismiss, getEl, syncSegmentUI } from './dom';

type ResultFilter = 'all' | 'winners' | 'blanks';

const SEARCH_VISIBLE_MIN_PLAYERS = 9;

interface ResultsModalDeps {
  getResults: () => RaceResult[];
  getParticipantCount: () => number;
  onSelectParticipant: (participantId: number) => void;
  onShareLink: () => void;
  onRematch: () => void;
  onNotify: (message: string) => void;
}

export class ResultsModal {
  private readonly backdrop = getEl<HTMLDivElement>('results-modal');
  private readonly summarySub = getEl<HTMLParagraphElement>('results-summary-sub');
  private readonly filterBar = getEl<HTMLDivElement>('results-filter');
  private readonly searchInput = getEl<HTMLInputElement>('results-search');
  private readonly listEl = getEl<HTMLDivElement>('results-list');

  private readonly deps: ResultsModalDeps;
  private locale: Locale;
  private activeFilter: ResultFilter = 'all';

  constructor(initialLocale: Locale, deps: ResultsModalDeps) {
    this.locale = initialLocale;
    this.deps = deps;

    bindModalDismiss(this.backdrop);
    this.bindEvents();
  }

  public setLocale(locale: Locale): void {
    this.locale = locale;
    this.refreshIfOpen();
  }

  public refreshIfOpen(): void {
    if (!this.backdrop.classList.contains('hidden')) {
      this.render();
    }
  }

  public open(): void {
    this.activeFilter = 'all';
    syncSegmentUI(this.filterBar, 'filter', 'all');
    this.searchInput.value = '';
    this.render();
    this.backdrop.classList.remove('hidden');
  }

  public close(): void {
    this.backdrop.classList.add('hidden');
  }

  private bindEvents(): void {
    this.filterBar.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-filter]');
      if (!btn?.dataset['filter']) return;
      this.activeFilter = btn.dataset['filter'] as ResultFilter;
      syncSegmentUI(this.filterBar, 'filter', this.activeFilter);
      this.render();
    });

    this.searchInput.addEventListener('input', () => this.render());

    getEl('btn-copy-results').addEventListener('click', async () => {
      const t = getDict(this.locale);
      const results = this.deps.getResults();
      if (!results.length) {
        this.deps.onNotify(t.snackNeedRaceFirst);
        return;
      }
      const ok = await copyToClipboard(formatLocalizedResultsText(results, this.locale));
      this.deps.onNotify(ok ? t.snackCopiedResults : t.snackCopyFailed);
    });

    getEl('btn-save-card').addEventListener('click', async () => {
      const t = getDict(this.locale);
      const results = this.deps.getResults();
      if (!results.length) {
        this.deps.onNotify(t.snackNeedRaceFirst);
        return;
      }
      const status = await downloadOrShareResultCard(results, this.locale);
      if (status === 'shared') this.deps.onNotify(t.snackCardShared);
      else if (status === 'downloaded') this.deps.onNotify(t.snackCardDownloaded);
      else if (status === 'failed') this.deps.onNotify(t.snackCardFailed);
    });

    getEl('btn-copy-url-modal').addEventListener('click', () => this.deps.onShareLink());

    getEl('btn-rematch').addEventListener('click', () => {
      this.close();
      this.deps.onRematch();
    });
  }

  private render(): void {
    const t = getDict(this.locale);
    const results = this.deps.getResults();
    const totalCount = this.deps.getParticipantCount();
    this.searchInput.classList.toggle('hidden', totalCount < SEARCH_VISIBLE_MIN_PLAYERS);
    const { winners, blanks, ordered } = partitionResults(results);

    if (results.length === 0) {
      this.summarySub.textContent = t.resultsPendingSub(totalCount);
      this.listEl.innerHTML = `<div class="results-empty">${t.resultsPendingEmptyHtml}</div>`;
      return;
    }

    this.summarySub.textContent = t.resultsDoneSub(
      results.length,
      totalCount,
      winners.length,
      blanks.length,
    );

    let list = ordered;
    if (this.activeFilter === 'winners') list = winners;
    if (this.activeFilter === 'blanks') list = blanks;

    const query = this.searchInput.value.trim().toLowerCase();
    if (query) {
      list = list.filter(
        (item) =>
          item.participant.name.toLowerCase().includes(query) ||
          item.reward.label.toLowerCase().includes(query),
      );
    }

    this.listEl.innerHTML = '';
    if (list.length === 0) {
      this.listEl.innerHTML = `<div class="results-empty">${t.resultsNoMatch}</div>`;
      return;
    }

    for (const item of list) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = `result-row ${item.reward.isBlank ? 'is-blank' : 'is-winner'}`;
      row.style.setProperty('--row-color', item.participant.color);

      const left = document.createElement('div');
      left.className = 'result-left';
      const bar = document.createElement('span');
      bar.className = 'result-bar';
      const nameWrap = document.createElement('div');
      nameWrap.className = 'result-name-wrap';
      const nameEl = document.createElement('div');
      nameEl.className = 'result-name';
      nameEl.textContent = item.participant.name;
      const metaEl = document.createElement('div');
      metaEl.className = 'result-meta';
      metaEl.textContent = t.resultRowMeta(
        item.startCol + 1,
        item.endCol + 1,
        item.turnCount,
      );
      nameWrap.append(nameEl, metaEl);
      left.append(bar, nameWrap);

      const right = document.createElement('div');
      right.className = 'result-right';
      if (item.hitTwist) {
        const twist = document.createElement('span');
        twist.className = 'twist-pill';
        twist.textContent = t.twistBadge;
        right.appendChild(twist);
      }
      const rewardEl = document.createElement('span');
      rewardEl.className = 'result-reward';
      rewardEl.textContent = item.reward.isBlank
        ? item.reward.label
        : `🏆 ${item.reward.label}`;
      right.appendChild(rewardEl);

      row.append(left, right);
      row.addEventListener('click', () => {
        this.close();
        this.deps.onSelectParticipant(item.participant.id);
      });
      this.listEl.appendChild(row);
    }
  }
}
