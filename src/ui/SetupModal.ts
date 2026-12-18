import { MAX_LANES } from '../core/constants';
import {
  buildRosterFromItems,
  detectTwoColumnPaste,
  parseBulkItems,
} from '../core/parser';
import { shuffleInPlace } from '../core/shuffle';
import type { GameConfig, LadderDensity, Locale, RaceSpeed } from '../core/types';
import { getDict } from '../i18n';
import { bindModalDismiss, getEl, syncSegmentUI } from './dom';

interface SetupApplyPayload {
  participantsText: string;
  rewardsText: string;
  density: LadderDensity;
  speed: RaceSpeed;
  mysteryCurtain: boolean;
  eventsEnabled: boolean;
}

function shuffleBulkText(rawText: string): string {
  const { items } = parseBulkItems(rawText, MAX_LANES);
  return shuffleInPlace(items).join('\n');
}

function splitWhitespaceToLines(rawText: string): string {
  return rawText
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join('\n');
}

export class SetupModal {
  private readonly backdrop = getEl<HTMLDivElement>('setup-modal');
  private readonly presetsRow = getEl<HTMLDivElement>('presets-row');
  private readonly pasteDetectBanner = getEl<HTMLDivElement>('paste-detect-banner');
  private readonly inputParticipants = getEl<HTMLTextAreaElement>('input-participants');
  private readonly inputRewards = getEl<HTMLTextAreaElement>('input-rewards');
  private readonly parsedPCount = getEl<HTMLElement>('parsed-p-count');
  private readonly parsedRCount = getEl<HTMLElement>('parsed-r-count');
  private readonly syncStatusBar = getEl<HTMLDivElement>('sync-status-bar');
  private readonly previewChips = getEl<HTMLDivElement>('preview-chips');
  private readonly segDensity = getEl<HTMLDivElement>('seg-density');
  private readonly segSpeed = getEl<HTMLDivElement>('seg-speed');
  private readonly chkMystery = getEl<HTMLInputElement>('chk-mystery');
  private readonly chkEvents = getEl<HTMLInputElement>('chk-events');

  private locale: Locale;
  private draftDensity: LadderDensity = 'normal';
  private draftSpeed: RaceSpeed = 'normal';

  private readonly onApply: (payload: SetupApplyPayload) => void;
  private readonly onNotify: (message: string) => void;

  constructor(
    initialLocale: Locale,
    onApply: (payload: SetupApplyPayload) => void,
    onNotify: (message: string) => void,
  ) {
    this.locale = initialLocale;
    this.onApply = onApply;
    this.onNotify = onNotify;

    bindModalDismiss(this.backdrop);
    this.renderPresets();
    this.bindEvents();
  }

  public setLocale(locale: Locale): void {
    this.locale = locale;
    this.renderPresets();
    if (!this.backdrop.classList.contains('hidden')) {
      this.refreshPreview();
    }
  }

  public open(config: GameConfig): void {
    this.inputParticipants.value = config.participantsText;
    this.inputRewards.value = config.rewardsText;
    this.draftDensity = config.density;
    this.draftSpeed = config.speed;
    syncSegmentUI(this.segDensity, 'density', this.draftDensity);
    syncSegmentUI(this.segSpeed, 'speed', this.draftSpeed);
    this.chkMystery.checked = config.mysteryCurtain;
    this.chkEvents.checked = config.eventsEnabled;
    this.pasteDetectBanner.classList.add('hidden');
    this.refreshPreview();
    this.backdrop.classList.remove('hidden');
  }

  public close(): void {
    this.backdrop.classList.add('hidden');
  }

  private renderPresets(): void {
    this.presetsRow.innerHTML = '';
    for (const preset of getDict(this.locale).presets) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-pill';
      btn.innerHTML = `<strong>${preset.title}</strong><span>${preset.subtitle}</span>`;
      btn.addEventListener('click', () => {
        this.inputParticipants.value = preset.participants;
        this.inputRewards.value = preset.rewards;
        if (preset.density) {
          this.draftDensity = preset.density;
          syncSegmentUI(this.segDensity, 'density', this.draftDensity);
        }
        if (typeof preset.mysteryCurtain === 'boolean') {
          this.chkMystery.checked = preset.mysteryCurtain;
        }
        this.pasteDetectBanner.classList.add('hidden');
        this.refreshPreview();
      });
      this.presetsRow.appendChild(btn);
    }
  }

  private bindEvents(): void {
    this.inputParticipants.addEventListener('input', () => this.refreshPreview());
    this.inputRewards.addEventListener('input', () => this.refreshPreview());

    this.inputParticipants.addEventListener('paste', (e) => {
      const text = e.clipboardData?.getData('text/plain');
      if (!text) return;
      const twoCol = detectTwoColumnPaste(text);
      if (!twoCol.isTwoColumn) return;
      e.preventDefault();
      this.inputParticipants.value = twoCol.left.join('\n');
      this.inputRewards.value = twoCol.right.join('\n');
      this.pasteDetectBanner.textContent = getDict(this.locale).pasteTwoColBanner(
        twoCol.left.length,
      );
      this.pasteDetectBanner.classList.remove('hidden');
      this.refreshPreview();
    });

    getEl('btn-shuffle-p').addEventListener('click', () => {
      this.inputParticipants.value = shuffleBulkText(this.inputParticipants.value);
      this.refreshPreview();
    });
    getEl('btn-split-space-p').addEventListener('click', () => {
      this.inputParticipants.value = splitWhitespaceToLines(this.inputParticipants.value);
      this.refreshPreview();
    });
    getEl('btn-clear-p').addEventListener('click', () => {
      this.inputParticipants.value = '';
      this.refreshPreview();
      this.inputParticipants.focus();
    });

    getEl('btn-shuffle-r').addEventListener('click', () => {
      this.inputRewards.value = shuffleBulkText(this.inputRewards.value);
      this.refreshPreview();
    });
    getEl('btn-pad-blank').addEventListener('click', () => this.padMissingBlanks());
    getEl('btn-clear-r').addEventListener('click', () => {
      this.inputRewards.value = '';
      this.refreshPreview();
      this.inputRewards.focus();
    });

    this.segDensity.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-density]');
      if (!btn?.dataset['density']) return;
      this.draftDensity = btn.dataset['density'] as LadderDensity;
      syncSegmentUI(this.segDensity, 'density', this.draftDensity);
    });

    this.segSpeed.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-speed]');
      if (!btn?.dataset['speed']) return;
      this.draftSpeed = btn.dataset['speed'] as RaceSpeed;
      syncSegmentUI(this.segSpeed, 'speed', this.draftSpeed);
    });

    getEl('btn-apply-setup').addEventListener('click', () => {
      this.onApply({
        participantsText: this.inputParticipants.value,
        rewardsText: this.inputRewards.value,
        density: this.draftDensity,
        speed: this.draftSpeed,
        mysteryCurtain: this.chkMystery.checked,
        eventsEnabled: this.chkEvents.checked,
      });
      this.close();
    });
  }

  private padMissingBlanks(): void {
    const t = getDict(this.locale);
    const pLen = parseBulkItems(this.inputParticipants.value, MAX_LANES).items.length;
    const rLen = parseBulkItems(this.inputRewards.value, MAX_LANES).items.length;
    const diff = pLen - rLen;
    if (diff <= 0) {
      this.onNotify(t.snackAlreadyEnoughRewards);
      return;
    }
    const existing = this.inputRewards.value.trim();
    const blank = t.rosterDefaults.blankFillLabel;
    const addition = diff === 1 ? blank : `${blank} x${diff}`;
    this.inputRewards.value = existing ? `${existing}\n${addition}` : addition;
    this.refreshPreview();
  }

  private refreshPreview(): void {
    const t = getDict(this.locale);
    const parsedP = parseBulkItems(this.inputParticipants.value, MAX_LANES);
    const parsedR = parseBulkItems(this.inputRewards.value, MAX_LANES);
    const pLen = parsedP.items.length;
    const rLen = parsedR.items.length;

    this.parsedPCount.textContent = t.countPeople(pLen);
    this.parsedRCount.textContent = t.countItems(rLen);

    const truncNote =
      parsedP.truncated || parsedR.truncated ? t.syncTruncatedNote(MAX_LANES) : '';
    if (pLen < 2 && rLen < 2) {
      this.syncStatusBar.className = 'sync-bar is-warn';
      this.syncStatusBar.textContent = t.syncMinWarn;
    } else if (pLen === rLen) {
      this.syncStatusBar.className = 'sync-bar';
      this.syncStatusBar.textContent = `${t.syncPerfect(pLen, rLen)}${truncNote}`;
    } else if (pLen > rLen) {
      this.syncStatusBar.className = 'sync-bar is-warn';
      this.syncStatusBar.textContent = `${t.syncNeedRewards(pLen - rLen)}${truncNote}`;
    } else {
      this.syncStatusBar.className = 'sync-bar is-warn';
      this.syncStatusBar.textContent = `${t.syncNeedParticipants(rLen - pLen, pLen + 1)}${truncNote}`;
    }

    const { participants } = buildRosterFromItems(
      parsedP.items,
      parsedR.items,
      t.rosterDefaults,
    );
    this.previewChips.innerHTML = '';
    const maxPreview = 18;
    for (const p of participants.slice(0, maxPreview)) {
      const chip = document.createElement('span');
      chip.className = 'preview-chip';
      chip.style.borderColor = `${p.color}66`;
      const dot = document.createElement('span');
      dot.style.cssText = `background:${p.color};box-shadow:0 0 6px ${p.color};width:7px;height:7px;border-radius:50%`;
      chip.append(dot, document.createTextNode(p.name));
      this.previewChips.appendChild(chip);
    }
    if (participants.length > maxPreview) {
      const more = document.createElement('span');
      more.className = 'preview-chip';
      more.textContent = t.previewMore(participants.length - maxPreview);
      this.previewChips.appendChild(more);
    }
  }
}
