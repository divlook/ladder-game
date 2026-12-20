import { generateLadderBoard, generateRandomSeed } from './core/ladder';
import { buildBalancedRoster } from './core/parser';
import { RaceEngine } from './core/raceEngine';
import type { GameConfig, Locale, RaceSignal, RaceSpeed } from './core/types';
import { findMatchingPresetId, getDict } from './i18n';
import { setupAds } from './platform/ads';
import { ArcadeAudio } from './platform/audio';
import { copyToClipboard } from './platform/exportCard';
import {
  buildShareUrl,
  clearShareUrlParams,
  loadInitialConfig,
  saveConfig,
} from './platform/storage';
import { NeonLadderScene } from './scene/NeonLadderScene';
import { applyStaticI18n, getEl } from './ui/dom';
import { ResultsModal } from './ui/ResultsModal';
import { SetupModal } from './ui/SetupModal';
import { StageOverlay } from './ui/StageOverlay';

const SPEED_ORDER: readonly RaceSpeed[] = ['dramatic', 'normal', 'turbo'];

class NeonLadderApp {
  private config: GameConfig;
  private readonly audio: ArcadeAudio;
  private readonly engine: RaceEngine;
  private readonly scene: NeonLadderScene;
  private readonly overlay: StageOverlay;
  private readonly setupModal: SetupModal;
  private readonly resultsModal: ResultsModal;

  constructor() {
    const { config, fromShareLink } = loadInitialConfig();
    this.config = config;
    this.audio = new ArcadeAudio(config.muted);

    this.engine = new RaceEngine((signal) => this.handleRaceSignal(signal));

    this.overlay = new StageOverlay(config.locale, {
      onOpenSetup: () => this.setupModal.open(this.config),
      onOpenResults: () => this.resultsModal.open(),
      onChangeLocale: (nextLocale) => this.handleLocaleChange(nextLocale),
      onStartAll: () => {
        this.engine.startAll();
        this.scene.frameOverview();
      },
      onStartSingle: (id) => {
        this.runSingleAction(this.engine.startSingle(id));
      },
      onStartNextSingle: () => {
        this.runSingleAction(this.engine.startNextSingle());
      },
      onShuffleLadder: () => {
        this.audio.playShuffle();
        this.updateConfig({ seed: generateRandomSeed() }, { rebuild: true, keepCamera: false });
        this.overlay.showSnackbar(getDict(this.config.locale).snackNewLadder);
      },
      onRevealAll: () => {
        if (!this.engine.revealAll()) return;
        this.scene.frameOverview();
        this.audio.playVictoryFanfare();
      },
      onToggleMystery: () => {
        this.audio.playUiClick();
        const next = !this.config.mysteryCurtain;
        this.updateConfig({ mysteryCurtain: next });
        const t = getDict(this.config.locale);
        this.overlay.showSnackbar(next ? t.snackMysteryOn : t.snackMysteryOff);
      },
      onToggleEvents: () => {
        this.audio.playUiClick();
        const next = !this.config.eventsEnabled;
        this.updateConfig({ eventsEnabled: next }, { rebuild: true, keepCamera: true });
        const t = getDict(this.config.locale);
        this.overlay.showSnackbar(next ? t.snackEventsOn : t.snackEventsOff);
      },
      onToggleMute: () => {
        const nextMuted = !this.config.muted;
        this.updateConfig({ muted: nextMuted });
        if (!nextMuted) this.audio.playUiClick();
      },
      onCycleSpeed: () => {
        this.audio.playUiClick();
        const nextIdx = (SPEED_ORDER.indexOf(this.config.speed) + 1) % SPEED_ORDER.length;
        this.updateConfig({ speed: SPEED_ORDER[nextIdx]! });
      },
      onResetCamera: () => {
        this.audio.playUiClick();
        this.engine.clearFocus();
        this.scene.frameOverview();
      },
      onClickReward: (col) => {
        this.audio.playUiClick();
        const hit = this.engine.highlightByRewardCol(col);
        if (hit && !hit.matched) this.scene.focusColumn(hit.targetCol);
      },
      onShareLink: () => this.copyShareLink(),
    });

    this.setupModal = new SetupModal(
      config.locale,
      (payload) => {
        this.audio.playShuffle();
        this.updateConfig(
          { ...payload, seed: generateRandomSeed() },
          { rebuild: true, keepCamera: false },
        );
        this.overlay.showSnackbar(
          getDict(this.config.locale).snackBoardReady(this.engine.getParticipants().length),
        );
      },
      (msg) => this.overlay.showSnackbar(msg),
    );

    this.resultsModal = new ResultsModal(config.locale, {
      getResults: () => this.engine.getResults(),
      getParticipantCount: () => this.engine.getParticipants().length,
      onSelectParticipant: (id) => {
        const endCol = this.engine.selectResultRunner(id);
        if (endCol !== null) this.scene.focusColumn(endCol);
      },
      onShareLink: () => this.copyShareLink(),
      onRematch: () => {
        this.audio.playShuffle();
        this.updateConfig({ seed: generateRandomSeed() }, { rebuild: true, keepCamera: false });
        this.overlay.showSnackbar(getDict(this.config.locale).snackRematch);
      },
      onNotify: (msg) => this.overlay.showSnackbar(msg),
    });

    setupAds();
    this.scene = new NeonLadderScene(
      getEl('stage-canvas'),
      getEl('stage-controls'),
      this.engine,
      (frame) => this.overlay.updateProjections(frame),
    );

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.setupModal.close();
        this.resultsModal.close();
        this.overlay.closeLanguageMenu();
      }
    });

    this.applyLocale(this.config.locale);
    this.updateConfig({}, { rebuild: true, keepCamera: false });

    if (fromShareLink) {
      this.overlay.showSnackbar(getDict(this.config.locale).snackShareLoaded);
    }
  }

  private runSingleAction(
    outcome: { action: 'launched' | 'focused' | 'highlighted'; targetCol: number } | null,
  ): void {
    if (outcome?.action === 'highlighted') {
      this.scene.focusColumn(outcome.targetCol);
    }
  }

  private handleLocaleChange(nextLocale: Locale): void {
    this.audio.playUiClick();

    const matchedPresetId = findMatchingPresetId(
      this.config.participantsText,
      this.config.rewardsText,
    );
    const localizedPreset = matchedPresetId
      ? getDict(nextLocale).presets.find((p) => p.id === matchedPresetId)
      : undefined;

    this.updateConfig(
      {
        locale: nextLocale,
        ...(localizedPreset
          ? {
              participantsText: localizedPreset.participants,
              rewardsText: localizedPreset.rewards,
            }
          : {}),
      },
      { rebuild: Boolean(localizedPreset), keepCamera: true },
    );
  }

  private async copyShareLink(): Promise<void> {
    const t = getDict(this.config.locale);
    const ok = await copyToClipboard(buildShareUrl(this.config));
    this.overlay.showSnackbar(ok ? t.snackLinkCopied : t.snackLinkFailed);
  }

  private applyLocale(locale: Locale): void {
    const t = getDict(locale);
    document.documentElement.lang = t.htmlLang;
    document.title = t.pageTitle;
    const descMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (descMeta) descMeta.content = t.metaDescription;

    applyStaticI18n(document, t);
    this.overlay.setLocale(locale);
    this.setupModal.setLocale(locale);
    this.resultsModal.setLocale(locale);
  }

  private updateConfig(
    patch: Partial<GameConfig>,
    options?: { rebuild?: boolean; keepCamera?: boolean },
  ): void {
    const prevLocale = this.config.locale;
    this.config = { ...this.config, ...patch };
    saveConfig(this.config);

    if (
      patch.participantsText !== undefined ||
      patch.rewardsText !== undefined ||
      patch.density !== undefined ||
      patch.seed !== undefined ||
      patch.mysteryCurtain !== undefined ||
      patch.eventsEnabled !== undefined ||
      patch.locale !== undefined
    ) {
      clearShareUrlParams();
    }

    this.audio.setMuted(this.config.muted);
    this.engine.setSpeed(this.config.speed);
    this.scene.setMysteryCurtain(this.config.mysteryCurtain);
    this.overlay.syncConfig(this.config);

    if (prevLocale !== this.config.locale) {
      this.applyLocale(this.config.locale);
    }

    if (options?.rebuild) {
      this.rebuildBoard(Boolean(options.keepCamera));
    }
  }

  private rebuildBoard(keepCamera: boolean): void {
    this.audio.stopTensionBed();
    const { rosterDefaults } = getDict(this.config.locale);
    const { participants, rewards } = buildBalancedRoster(
      this.config.participantsText,
      this.config.rewardsText,
      rosterDefaults,
    );
    const board = generateLadderBoard({
      laneCount: participants.length,
      density: this.config.density,
      seed: this.config.seed,
      eventsEnabled: this.config.eventsEnabled,
    });

    this.engine.setBoard(board, participants, rewards);
    this.overlay.setRoster(participants, rewards);
    this.scene.rebuildBoard(keepCamera);
    this.resultsModal.refreshIfOpen();
  }

  private handleRaceSignal(signal: RaceSignal): void {
    this.scene.handleSignal(signal);
    this.overlay.showSignalToast(signal);

    switch (signal.type) {
      case 'launch':
        this.audio.playLaunch();
        break;
      case 'rungTurn':
        this.audio.playRungTurn(signal.y);
        break;
      case 'twistReveal':
        this.audio.playTwistReveal();
        break;
      case 'boost':
        this.audio.playBoost();
        break;
      case 'slow':
        this.audio.playSlowTrap();
        break;
      case 'photoFinishStart':
        this.audio.startTensionBed();
        break;
      case 'photoFinishEnd':
        this.audio.stopTensionBed();
        break;
      case 'runnerFinish':
        this.overlay.markRunnerFinished(signal.result);
        if (!signal.bulk) {
          this.resultsModal.refreshIfOpen();
          if (signal.result.reward.isBlank) this.audio.playBlankDrop();
          else this.audio.playVictoryFanfare();
        }
        break;
      case 'allFinished':
        this.audio.stopTensionBed();
        this.resultsModal.refreshIfOpen();
        this.overlay.showSnackbar(getDict(this.config.locale).snackAllFinished);
        break;
      case 'stateChange':
        this.overlay.setRaceState(signal.state);
        break;
      case 'reset':
        this.audio.stopTensionBed();
        this.overlay.resetRaceVisuals();
        this.resultsModal.refreshIfOpen();
        break;
    }
  }
}

new NeonLadderApp();
