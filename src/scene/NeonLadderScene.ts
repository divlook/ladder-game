import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import { RUNG_Y_MAX, RUNG_Y_MIN } from '../core/constants';
import type { RaceEngine } from '../core/raceEngine';
import type {
  ProjectedAnchor,
  ProjectionFrame,
  RaceSignal,
} from '../core/types';
import { StagePass } from './StagePass';
import { BoardView } from './boardView';
import { CameraRig } from './cameraRig';
import {
  COMPACT_BREAKPOINT,
  NEON_HEX,
  STAGE_Z,
  THEME_BG_HEX,
} from './constants';
import { MysteryShield } from './mysteryShield';
import { NeonParticleSystem } from './particles';
import { createFloorGridTexture, createGlowTexture } from './textures';

export class NeonLadderScene {
  private readonly stagePass: StagePass;
  private readonly engine: RaceEngine;
  private readonly onProjectionUpdate: (frame: ProjectionFrame) => void;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly fog: THREE.FogExp2;
  private readonly cameraRig: CameraRig;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private readonly boardView: BoardView;
  private readonly particles: NeonParticleSystem;
  private readonly mysteryShield: MysteryShield;
  private readonly stageGroup = new THREE.Group();
  private ambientStars: THREE.Points | null = null;
  private floorMesh: THREE.Mesh | null = null;

  private mysteryEnabled = false;
  private lastTimestamp = 0;
  private elapsed = 0;
  private readonly tmpVec = new THREE.Vector3();

  constructor(
    private readonly screen: HTMLElement,
    private readonly controls: HTMLElement,
    engine: RaceEngine,
    onProjectionUpdate: (frame: ProjectionFrame) => void,
  ) {
    this.engine = engine;
    this.onProjectionUpdate = onProjectionUpdate;

    const width = controls.clientWidth;
    const height = controls.clientHeight;
    const isCompact = width < COMPACT_BREAKPOINT;

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(THEME_BG_HEX, 0.012);
    this.scene.fog = this.fog;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !isCompact,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setClearColor(THEME_BG_HEX);
    screen.appendChild(this.renderer.domElement);

    this.cameraRig = new CameraRig(controls, width, height, () => {
      this.engine.clearFocus();
    });

    const glowTexture = createGlowTexture(128);
    const floorTexture = createFloorGridTexture(512);
    this.boardView = new BoardView(glowTexture);
    this.particles = new NeonParticleSystem(glowTexture);
    this.mysteryShield = new MysteryShield(12, 10);

    this.setupStage(glowTexture, floorTexture);
    this.scene.add(this.stageGroup);
    this.scene.add(this.boardView.boardGroup);
    this.scene.add(this.boardView.runnersGroup);
    this.scene.add(this.mysteryShield.mesh);
    this.scene.add(this.particles.group);

    this.stagePass = new StagePass(this.scene, this.cameraRig.camera, this.stageGroup);
    this.applyViewportQuality();
    try {
      const composer = new EffectComposer(this.renderer);
      composer.addPass(this.stagePass);
      const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.45, 0.36, 0.44);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloom;
    } catch {
      // Fall back to direct rendering if the host WebGL context lacks float render targets.
      this.composer = null;
      this.bloomPass = null;
    }

    const observer = new ResizeObserver(() => this.handleResize());
    observer.observe(screen);
    observer.observe(controls);

    this.lastTimestamp = performance.now();
    requestAnimationFrame(this.animate);
  }

  public rebuildBoard(keepCamera: boolean): void {
    const board = this.engine.getBoard();
    if (!board) return;

    const bounds = this.boardView.build(
      board,
      this.engine.getParticipants(),
      this.engine.getRewards(),
    );
    this.cameraRig.setBounds(bounds);
    this.particles.clear();
    // Scale fog inversely on wide 20-60 lane boards so distant outer lanes stay crisp.
    this.fog.density = Math.min(0.012, 0.24 / Math.max(20, bounds.width * 0.72));

    if (this.floorMesh) {
      this.floorMesh.position.y = -bounds.height / 2 - 2.15;
    }

    const rungSpan = RUNG_Y_MAX - RUNG_Y_MIN;
    this.mysteryShield.resize(
      bounds.width + bounds.laneSpacing * 1.4,
      bounds.height * (rungSpan + 0.08),
      Math.max(1.8, bounds.laneSpacing * 1.15),
    );
    this.mysteryShield.snapEnabled(this.mysteryEnabled);

    if (!keepCamera) {
      this.cameraRig.snapOverview();
    }
  }

  public setMysteryCurtain(enabled: boolean): void {
    this.mysteryEnabled = enabled;
    this.mysteryShield.setEnabled(enabled && this.engine.getRaceState() !== 'finished');
  }

  public frameOverview(): void {
    this.cameraRig.frameOverview();
  }

  public focusColumn(col: number): void {
    this.cameraRig.focusX(this.boardView.colToX(col));
  }

  public handleSignal(signal: RaceSignal): void {
    switch (signal.type) {
      case 'launch':
        for (const id of signal.participantIds) {
          const p = this.engine.getParticipants()[id];
          if (!p) continue;
          this.boardView.flashLaunchPod(id);
          const origin = this.boardView.toWorldPos(id, 0, STAGE_Z.marble);
          this.particles.emitSparks(origin, p.accentHex, 16, 4.5, -5);
          this.particles.emitShockwave(origin, p.accentHex, 1.8, 0.38);
        }
        break;
      case 'rungTurn':
        this.boardView.flashRung(signal.rungId, signal.participant.accentHex);
        this.particles.emitSparks(
          this.boardView.toWorldPos(signal.col, signal.y, STAGE_Z.marble),
          signal.participant.accentHex,
          10,
          3.4,
          -7,
        );
        break;
      case 'twistReveal': {
        this.boardView.revealTwistRung(signal.rungId, true);
        const pos = this.boardView.getRungWorldPos(signal.rungId);
        if (pos) {
          this.particles.emitSparks(pos, NEON_HEX.magenta, 28, 6.2, -5.5);
          this.particles.emitShockwave(pos, NEON_HEX.magenta, 3.2, 0.52);
          this.particles.emitShockwave(pos, NEON_HEX.gold, 2.2, 0.42);
        }
        this.cameraRig.addShake(0.32);
        break;
      }
      case 'boost': {
        this.boardView.flashEventNode(signal.eventId);
        const pos = this.boardView.toWorldPos(signal.col, signal.y, STAGE_Z.marble);
        this.particles.emitSparks(pos, NEON_HEX.gold, 22, 5.4, -4);
        this.particles.emitShockwave(pos, NEON_HEX.gold, 2.5, 0.44);
        break;
      }
      case 'slow': {
        this.boardView.flashEventNode(signal.eventId);
        const pos = this.boardView.toWorldPos(signal.col, signal.y, STAGE_Z.marble);
        this.particles.emitSparks(pos, NEON_HEX.purple, 18, 3.2, -3);
        this.particles.emitShockwave(pos, NEON_HEX.purple, 2.2, 0.46);
        break;
      }
      case 'runnerFinish': {
        const { result } = signal;
        this.boardView.lightPortal(
          result.endCol,
          result.participant.accentHex,
          result.reward.isBlank,
        );
        if (!signal.bulk) {
          const pos = this.boardView.toWorldPos(result.endCol, 1, STAGE_Z.marble);
          if (!result.reward.isBlank) {
            this.particles.emitFirework(pos, result.participant.accentHex);
            this.cameraRig.addShake(0.38);
          } else {
            this.particles.emitSparks(pos, 0x8f7cff, 16, 3.6, -7.5);
          }
        }
        break;
      }
      case 'allFinished':
        this.boardView.revealAllTwistRungs();
        this.mysteryShield.setEnabled(false);
        break;
      case 'reset':
        this.boardView.resetVisuals();
        this.particles.clear();
        this.mysteryShield.setEnabled(this.mysteryEnabled);
        this.cameraRig.frameOverview();
        break;
      case 'photoFinishStart':
      case 'photoFinishEnd':
      case 'stateChange':
        break;
    }
  }

  private setupStage(
    glowTexture: THREE.CanvasTexture,
    floorTexture: THREE.CanvasTexture,
  ): void {
    this.scene.add(new THREE.AmbientLight(0x88a8ff, 0.72));

    const keyLight = new THREE.DirectionalLight(0x7fe7ff, 1.4);
    keyLight.position.set(10, 18, 22);
    this.scene.add(keyLight);

    const magentaFill = new THREE.PointLight(NEON_HEX.magenta, 32, 55, 1.5);
    magentaFill.position.set(-14, 4, 10);
    this.scene.add(magentaFill);

    const cyanFill = new THREE.PointLight(NEON_HEX.cyan, 32, 55, 1.5);
    cyanFill.position.set(14, -4, 10);
    this.scene.add(cyanFill);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      new THREE.MeshStandardMaterial({
        map: floorTexture,
        roughness: 0.32,
        metalness: 0.72,
        emissive: new THREE.Color(0x0a1738),
        emissiveIntensity: 0.55,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -9.4;
    this.floorMesh = floor;
    this.stageGroup.add(floor);

    const starCount = 220;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const palette = [NEON_HEX.cyan, NEON_HEX.magenta, NEON_HEX.purple, NEON_HEX.gold];
    const tmpColor = new THREE.Color();
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 90;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 44;
      starPositions[i * 3 + 2] = -4 - Math.random() * 40;
      tmpColor.setHex(palette[i % palette.length]!);
      starColors[i * 3] = tmpColor.r;
      starColors[i * 3 + 1] = tmpColor.g;
      starColors[i * 3 + 2] = tmpColor.b;
    }
    const starGeom = new THREE.BufferGeometry();
    starGeom.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeom.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    this.ambientStars = new THREE.Points(
      starGeom,
      new THREE.PointsMaterial({
        size: 0.36,
        map: glowTexture,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
      }),
    );
    this.stageGroup.add(this.ambientStars);
  }

  private applyViewportQuality(): void {
    this.stagePass.resize(this.screen, this.controls);
    const width = this.screen.clientWidth;
    const height = this.screen.clientHeight;
    const isCompact = this.controls.clientWidth < COMPACT_BREAKPOINT;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, isCompact ? 1.5 : 2);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setPixelRatio(pixelRatio);
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.strength = isCompact ? 0.36 : 0.45;
    }
  }

  private handleResize(): void {
    const width = this.controls.clientWidth;
    const height = this.controls.clientHeight;
    if (!width || !height) return;
    this.applyViewportQuality();
    this.cameraRig.syncViewport(width, height, this.engine.getFocusedRunnerId() !== null);
  }

  private animate = (timestamp: number): void => {
    requestAnimationFrame(this.animate);

    const rawDt = Math.min(0.05, Math.max(0.001, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    this.elapsed += rawDt;

    this.engine.step(rawDt);

    const runnerStates = this.engine.getRunnerStates();
    const activeMarblePositions = this.boardView.syncRunners(
      runnerStates,
      this.engine.getHighlightedId(),
      rawDt,
    );

    for (const state of runnerStates) {
      if (!state.finished && state.boosted && Math.random() < 0.55) {
        const pos = this.boardView.getMarbleWorldPos(state.participant.id);
        if (pos) this.particles.emitSparks(pos, NEON_HEX.gold, 2, 2.2, -2);
      }
    }

    this.boardView.updateAnimations(rawDt, this.elapsed);
    if (this.ambientStars) {
      this.ambientStars.rotation.y = Math.sin(this.elapsed * 0.08) * 0.08;
      this.ambientStars.position.y = Math.sin(this.elapsed * 0.25) * 0.5;
    }
    this.mysteryShield.update(rawDt, this.elapsed, activeMarblePositions);
    this.particles.update(rawDt);

    const focusedId = this.engine.getFocusedRunnerId();
    let followState: { position: THREE.Vector3; boosted: boolean; photoFinish: boolean } | null =
      null;
    if (focusedId !== null) {
      const pos = this.boardView.getMarbleWorldPos(focusedId);
      const runnerState = runnerStates.find((r) => r.participant.id === focusedId);
      if (pos && runnerState) {
        followState = {
          position: pos,
          boosted: runnerState.boosted,
          photoFinish: this.engine.isPhotoFinishActive(),
        };
      }
    }
    this.cameraRig.update(rawDt, this.elapsed, followState);

    if (this.composer) {
      this.composer.render();
    } else {
      this.stagePass.render(this.renderer);
    }

    this.emitProjections();
  };

  private emitProjections(): void {
    const board = this.engine.getBoard();
    if (!board) return;
    const width = this.controls.clientWidth;
    const height = this.controls.clientHeight;
    if (width <= 0 || height <= 0) return;

    const halfH = this.boardView.getBounds().height / 2;
    const participants: ProjectedAnchor[] = [];
    const rewards: ProjectedAnchor[] = [];

    const projectPoint = (wx: number, wy: number, wz: number): ProjectedAnchor => {
      this.tmpVec.set(wx, wy, wz);
      this.tmpVec.project(this.cameraRig.camera);
      return {
        x: (this.tmpVec.x * 0.5 + 0.5) * width,
        y: (-this.tmpVec.y * 0.5 + 0.5) * height,
        visible: this.tmpVec.z >= -1 && this.tmpVec.z <= 1,
      };
    };

    for (let i = 0; i < board.laneCount; i++) {
      const x = this.boardView.colToX(i);
      participants.push(projectPoint(x, halfH + 0.85, 0.15));
      rewards.push(projectPoint(x, -halfH - 0.92, 0.15));
    }

    const visibleSpans: number[] = [];
    const inViewSpans: number[] = [];
    for (let i = 0; i < participants.length - 1; i++) {
      const a = participants[i]!;
      const b = participants[i + 1]!;
      if (!a.visible || !b.visible) continue;
      const span = Math.abs(b.x - a.x);
      visibleSpans.push(span);
      if ((a.x >= 0 && a.x <= width) || (b.x >= 0 && b.x <= width)) {
        inViewSpans.push(span);
      }
    }
    const sampleSpans = inViewSpans.length > 0 ? inViewSpans : visibleSpans;
    let lanePixelWidth = 120;
    if (sampleSpans.length > 0) {
      sampleSpans.sort((a, b) => a - b);
      lanePixelWidth = sampleSpans[sampleSpans.length >> 1]!;
    }

    this.onProjectionUpdate({
      participants,
      rewards,
      lanePixelWidth,
      activeRunners: this.engine.getActiveRunnerSnapshots(),
      focusedParticipantId: this.engine.getFocusedRunnerId(),
    });
  }
}
