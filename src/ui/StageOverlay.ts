import type {
  ActiveRunnerSnapshot,
  GameConfig,
  Locale,
  Participant,
  ProjectionFrame,
  RaceResult,
  RaceSignal,
  RaceState,
  Reward,
} from '../core/types';
import { getDict, SUPPORTED_LOCALES } from '../i18n';
import { getEl } from './dom';

interface StageOverlayActions {
  onOpenSetup: () => void;
  onOpenResults: () => void;
  onChangeLocale: (locale: Locale) => void;
  onStartAll: () => void;
  onStartSingle: (participantId: number) => void;
  onStartNextSingle: () => void;
  onShuffleLadder: () => void;
  onRevealAll: () => void;
  onToggleMystery: () => void;
  onToggleEvents: () => void;
  onToggleMute: () => void;
  onCycleSpeed: () => void;
  onResetCamera: () => void;
  onClickReward: (rewardCol: number) => void;
  onShareLink: () => void;
}

interface PlayerBadgeEntry {
  el: HTMLButtonElement;
  textEl: HTMLSpanElement;
}

interface RewardBadgeEntry {
  el: HTMLButtonElement;
  textEl: HTMLSpanElement;
  winnerTagEl: HTMLSpanElement;
}

interface ActiveToast {
  el: HTMLDivElement;
  fadeTimer: number;
  removeTimer: number;
}

export class StageOverlay {
  private readonly labelsLayer = getEl<HTMLDivElement>('stage-labels');
  private readonly rosterCountBadge = getEl<HTMLSpanElement>('roster-count-badge');
  private readonly btnToggleMystery = getEl<HTMLButtonElement>('btn-toggle-mystery');
  private readonly btnToggleEvents = getEl<HTMLButtonElement>('btn-toggle-events');
  private readonly btnToggleMute = getEl<HTMLButtonElement>('btn-toggle-mute');
  private readonly muteIcon = getEl<HTMLSpanElement>('mute-icon');
  private readonly btnLangMenu = getEl<HTMLButtonElement>('btn-lang-menu');
  private readonly langCodeLabel = getEl<HTMLSpanElement>('lang-code-label');
  private readonly langPopover = getEl<HTMLDivElement>('lang-popover');
  private readonly eventToastArea = getEl<HTMLDivElement>('event-toast-area');
  private readonly stageHint = getEl<HTMLDivElement>('stage-hint');
  private readonly runnerStrip = getEl<HTMLDivElement>('runner-strip');
  private readonly btnRaceAll = getEl<HTMLButtonElement>('btn-race-all');
  private readonly raceAllLabel = getEl<HTMLSpanElement>('race-all-label');
  private readonly speedLabel = getEl<HTMLSpanElement>('speed-label');
  private readonly resultsDot = getEl<HTMLSpanElement>('results-dot');
  private readonly snackbar = getEl<HTMLDivElement>('snackbar');

  private readonly actions: StageOverlayActions;
  private locale: Locale;
  private raceState: RaceState = 'idle';
  private participants: readonly Participant[] = [];
  private rewards: readonly Reward[] = [];

  private playerBadges: PlayerBadgeEntry[] = [];
  private rewardBadges: RewardBadgeEntry[] = [];
  private runnerChips = new Map<number, HTMLButtonElement>();
  private overviewChipEl: HTMLButtonElement | null = null;
  private activeRunnerMap = new Map<number, ActiveRunnerSnapshot>();
  private activeToasts: ActiveToast[] = [];
  private snackbarTimer = 0;
  private hintDismissed = false;

  constructor(initialLocale: Locale, actions: StageOverlayActions) {
    this.locale = initialLocale;
    this.actions = actions;
    this.bindEvents();
  }

  public syncConfig(config: GameConfig): void {
    this.btnToggleMystery.classList.toggle('is-active', config.mysteryCurtain);
    this.btnToggleMystery.setAttribute('aria-pressed', String(config.mysteryCurtain));

    this.btnToggleEvents.classList.toggle('is-active', config.eventsEnabled);
    this.btnToggleEvents.setAttribute('aria-pressed', String(config.eventsEnabled));

    this.btnToggleMute.setAttribute('aria-pressed', String(config.muted));
    this.muteIcon.textContent = config.muted ? '🔇' : '🔊';

    this.speedLabel.textContent = getDict(config.locale).speedLabels[config.speed];
  }

  public setLocale(locale: Locale): void {
    this.locale = locale;
    const t = getDict(locale);
    const activeMeta = SUPPORTED_LOCALES.find((l) => l.code === locale);
    this.langCodeLabel.textContent = activeMeta?.short ?? 'KO';
    this.renderLanguageMenu();

    if (this.participants.length > 0) {
      this.rosterCountBadge.textContent = t.countPeople(this.participants.length);
      this.participants.forEach((p, idx) => {
        const badge = this.playerBadges[idx];
        if (badge) badge.el.title = t.playerBadgeTitle(p.name);
      });
    }
    if (this.overviewChipEl) {
      this.overviewChipEl.textContent = t.overviewChip;
    }
    this.setRaceState(this.raceState);
  }

  public setRoster(
    participants: readonly Participant[],
    rewards: readonly Reward[],
  ): void {
    this.participants = participants;
    this.rewards = rewards;
    this.clearToasts();
    this.resultsDot.classList.add('hidden');
    this.rosterCountBadge.textContent = getDict(this.locale).countPeople(participants.length);
    this.rebuildBadges();
    this.rebuildRunnerStrip();
  }

  public resetRaceVisuals(): void {
    this.clearToasts();
    this.resultsDot.classList.add('hidden');
    for (const badge of this.rewardBadges) {
      badge.el.classList.remove('is-won');
      badge.el.style.removeProperty('--winner-color');
      badge.winnerTagEl.textContent = '';
      badge.winnerTagEl.classList.add('hidden');
    }
    for (const chip of this.runnerChips.values()) {
      chip.classList.remove('is-done');
    }
  }

  public setRaceState(state: RaceState): void {
    this.raceState = state;
    const t = getDict(this.locale);
    if (state === 'racing') {
      this.raceAllLabel.textContent = t.btnRacing;
      this.btnRaceAll.disabled = true;
    } else if (state === 'finished') {
      this.raceAllLabel.textContent = t.btnRaceAgain;
      this.btnRaceAll.disabled = false;
      this.resultsDot.classList.remove('hidden');
    } else {
      this.raceAllLabel.textContent = t.btnRaceAll;
      this.btnRaceAll.disabled = false;
    }
  }

  public markRunnerFinished(result: RaceResult): void {
    this.resultsDot.classList.remove('hidden');

    const badge = this.rewardBadges[result.endCol];
    if (badge) {
      badge.el.classList.add('is-won');
      badge.el.style.setProperty('--winner-color', result.participant.color);
      badge.winnerTagEl.textContent = result.participant.name;
      badge.winnerTagEl.classList.remove('hidden');
    }

    this.runnerChips.get(result.participant.id)?.classList.add('is-done');
  }

  public updateProjections(frame: ProjectionFrame): void {
    const isMini = frame.lanePixelWidth < 44;
    const isCompact = !isMini && frame.lanePixelWidth < 92;
    this.labelsLayer.classList.toggle('tier-mini', isMini);
    this.labelsLayer.classList.toggle('is-crowded', frame.lanePixelWidth < 28);
    this.labelsLayer.classList.toggle('tier-compact', isCompact);
    const dynamicMaxW = Math.max(30, Math.min(144, Math.floor(frame.lanePixelWidth - 6)));
    this.labelsLayer.style.setProperty('--lane-max-w', `${dynamicMaxW}px`);

    this.activeRunnerMap.clear();
    for (const r of frame.activeRunners) {
      this.activeRunnerMap.set(r.participantId, r);
    }

    for (let i = 0; i < frame.participants.length; i++) {
      const anchor = frame.participants[i]!;
      const badge = this.playerBadges[i];
      if (!badge) continue;

      if (!anchor.visible) {
        badge.el.style.display = 'none';
        continue;
      }
      badge.el.style.display = 'inline-flex';
      badge.el.style.transform = `translate3d(${anchor.x.toFixed(1)}px, ${anchor.y.toFixed(1)}px, 0) translate(-50%, -100%)`;

      const runnerState = this.activeRunnerMap.get(i);
      const isFocused = frame.focusedParticipantId === i;
      badge.el.classList.toggle('is-racing', Boolean(runnerState && !runnerState.finished));
      badge.el.classList.toggle('is-finished', Boolean(runnerState?.finished));
      badge.el.classList.toggle('is-focused', isFocused);

      const p = this.participants[i];
      if (p) {
        const desired = isMini && !isFocused ? `${i + 1}` : p.name;
        if (badge.textEl.textContent !== desired) badge.textEl.textContent = desired;
      }
    }

    for (let i = 0; i < frame.rewards.length; i++) {
      const anchor = frame.rewards[i]!;
      const badge = this.rewardBadges[i];
      if (!badge) continue;

      if (!anchor.visible) {
        badge.el.style.display = 'none';
        continue;
      }
      badge.el.style.display = 'inline-flex';
      badge.el.style.transform = `translate3d(${anchor.x.toFixed(1)}px, ${anchor.y.toFixed(1)}px, 0) translate(-50%, 0%)`;

      const r = this.rewards[i];
      if (r) {
        const desired = isMini ? (r.isBlank ? '·' : '★') : r.label;
        if (badge.textEl.textContent !== desired) badge.textEl.textContent = desired;
      }
    }

    if (this.overviewChipEl) {
      this.overviewChipEl.classList.toggle('is-focused', frame.focusedParticipantId === null);
    }
    for (const [id, chip] of this.runnerChips.entries()) {
      chip.classList.toggle('is-focused', frame.focusedParticipantId === id);
    }
  }

  public showSignalToast(signal: RaceSignal): void {
    const t = getDict(this.locale);
    let kind: 'twist' | 'boost' | 'slow' | 'photofinish' | 'finish';
    let message: string;

    switch (signal.type) {
      case 'twistReveal':
        if (!signal.announce) return;
        kind = 'twist';
        message = t.eventTwistGate(signal.participant.name);
        break;
      case 'boost':
        if (!signal.announce) return;
        kind = 'boost';
        message = t.eventBoost(signal.participant.name);
        break;
      case 'slow':
        if (!signal.announce) return;
        kind = 'slow';
        message = t.eventSlow(signal.participant.name);
        break;
      case 'photoFinishStart':
        kind = 'photofinish';
        message = t.eventPhotoFinish(signal.participant.name);
        break;
      case 'runnerFinish':
        if (signal.bulk) return;
        kind = 'finish';
        message = signal.result.reward.isBlank
          ? t.eventFinishBlank(signal.result.participant.name, signal.result.reward.label)
          : t.eventFinishWin(signal.result.participant.name, signal.result.reward.label);
        break;
      default:
        return;
    }

    const el = document.createElement('div');
    el.className = `event-pill kind-${kind}`;
    el.textContent = message;
    this.eventToastArea.appendChild(el);

    while (this.activeToasts.length >= 2) {
      this.evictToast(this.activeToasts[0]!);
    }

    const ttl = kind === 'twist' || kind === 'finish' ? 2800 : 1900;
    const entry: ActiveToast = { el, fadeTimer: 0, removeTimer: 0 };
    entry.fadeTimer = window.setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.3s ease';
      entry.removeTimer = window.setTimeout(() => this.evictToast(entry), 320);
    }, ttl);
    this.activeToasts.push(entry);
  }

  public showSnackbar(message: string): void {
    this.snackbar.textContent = message;
    this.snackbar.classList.remove('hidden');
    window.clearTimeout(this.snackbarTimer);
    this.snackbarTimer = window.setTimeout(() => {
      this.snackbar.classList.add('hidden');
    }, 2800);
  }

  public closeLanguageMenu(): void {
    this.langPopover.classList.add('hidden');
    this.btnLangMenu.setAttribute('aria-expanded', 'false');
  }

  private clearToasts(): void {
    while (this.activeToasts.length > 0) {
      this.evictToast(this.activeToasts[0]!);
    }
  }

  private evictToast(entry: ActiveToast): void {
    window.clearTimeout(entry.fadeTimer);
    window.clearTimeout(entry.removeTimer);
    entry.el.remove();
    const idx = this.activeToasts.indexOf(entry);
    if (idx >= 0) this.activeToasts.splice(idx, 1);
  }

  private dismissHint(): void {
    if (this.hintDismissed) return;
    this.hintDismissed = true;
    this.stageHint.classList.add('is-dismissed');
  }

  private renderLanguageMenu(): void {
    this.langPopover.innerHTML = '';
    for (const item of SUPPORTED_LOCALES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lang-option${item.code === this.locale ? ' is-active' : ''}`;
      btn.setAttribute('role', 'menuitemradio');
      btn.setAttribute('aria-checked', String(item.code === this.locale));
      btn.innerHTML = `<span>${item.nativeName}</span><span class="lang-option-code">${item.short}</span>`;
      btn.addEventListener('click', () => {
        this.closeLanguageMenu();
        if (item.code !== this.locale) {
          this.actions.onChangeLocale(item.code);
        }
      });
      this.langPopover.appendChild(btn);
    }
  }

  private rebuildBadges(): void {
    const t = getDict(this.locale);
    this.labelsLayer.innerHTML = '';
    this.playerBadges = [];
    this.rewardBadges = [];

    for (const p of this.participants) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'node-badge is-player';
      el.style.setProperty('--badge-accent', p.color);
      el.title = t.playerBadgeTitle(p.name);

      const dot = document.createElement('span');
      dot.className = 'badge-dot';
      const textEl = document.createElement('span');
      textEl.className = 'badge-text';
      textEl.textContent = p.name;
      el.append(dot, textEl);

      el.addEventListener('click', () => {
        this.dismissHint();
        this.actions.onStartSingle(p.id);
      });
      this.labelsLayer.appendChild(el);
      this.playerBadges.push({ el, textEl });
    }

    for (const r of this.rewards) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `node-badge is-reward${r.isBlank ? ' is-blank' : ''}`;
      el.title = r.label;

      const textEl = document.createElement('span');
      textEl.className = 'badge-text';
      textEl.textContent = r.label;
      const winnerTagEl = document.createElement('span');
      winnerTagEl.className = 'winner-tag hidden';
      el.append(textEl, winnerTagEl);

      el.addEventListener('click', () => this.actions.onClickReward(r.id));
      this.labelsLayer.appendChild(el);
      this.rewardBadges.push({ el, textEl, winnerTagEl });
    }
  }

  private rebuildRunnerStrip(): void {
    this.runnerStrip.innerHTML = '';
    this.runnerChips.clear();

    const overviewBtn = document.createElement('button');
    overviewBtn.type = 'button';
    overviewBtn.className = 'runner-chip';
    overviewBtn.textContent = getDict(this.locale).overviewChip;
    overviewBtn.addEventListener('click', () => this.actions.onResetCamera());
    this.runnerStrip.appendChild(overviewBtn);
    this.overviewChipEl = overviewBtn;

    for (const p of this.participants) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'runner-chip';
      chip.style.setProperty('--chip-color', p.color);

      const dot = document.createElement('span');
      dot.className = 'runner-chip-dot';
      const label = document.createElement('span');
      label.textContent = p.name;
      chip.append(dot, label);

      chip.addEventListener('click', () => {
        this.dismissHint();
        this.actions.onStartSingle(p.id);
      });
      this.runnerStrip.appendChild(chip);
      this.runnerChips.set(p.id, chip);
    }
  }

  private bindEvents(): void {
    getEl('btn-reset-cam').addEventListener('click', () => this.actions.onResetCamera());
    getEl('btn-open-setup').addEventListener('click', () => this.actions.onOpenSetup());
    this.btnToggleMystery.addEventListener('click', () => this.actions.onToggleMystery());
    this.btnToggleEvents.addEventListener('click', () => this.actions.onToggleEvents());
    this.btnToggleMute.addEventListener('click', () => this.actions.onToggleMute());
    getEl('btn-share-link').addEventListener('click', () => this.actions.onShareLink());

    this.btnLangMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = this.langPopover.classList.contains('hidden');
      this.langPopover.classList.toggle('hidden', !willOpen);
      this.btnLangMenu.setAttribute('aria-expanded', String(willOpen));
    });

    document.addEventListener('click', (e) => {
      if (
        !this.langPopover.classList.contains('hidden') &&
        !(e.target as HTMLElement).closest('.lang-wrap')
      ) {
        this.closeLanguageMenu();
      }
    });

    this.btnRaceAll.addEventListener('click', () => {
      this.dismissHint();
      this.actions.onStartAll();
    });
    getEl('btn-race-next').addEventListener('click', () => {
      this.dismissHint();
      this.actions.onStartNextSingle();
    });
    getEl('btn-shuffle-ladder').addEventListener('click', () =>
      this.actions.onShuffleLadder(),
    );
    getEl('btn-speed-cycle').addEventListener('click', () => this.actions.onCycleSpeed());
    getEl('btn-reveal-all').addEventListener('click', () => {
      this.dismissHint();
      this.actions.onRevealAll();
    });
    getEl('btn-open-results').addEventListener('click', () =>
      this.actions.onOpenResults(),
    );
  }
}
