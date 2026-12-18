import * as THREE from 'three';

import type {
  LadderBoard,
  Participant,
  Reward,
  RunnerFrameState,
} from '../core/types';
import {
  type BoardBounds,
  DEFAULT_BOARD_BOUNDS,
  NEON_HEX,
  STAGE_Z,
} from './constants';

const RUNG_STYLE = {
  normal: { color: NEON_HEX.rungCyan, emissiveIntensity: 1.05 },
  twist: { color: NEON_HEX.magenta, emissiveIntensity: 2.3 },
  capEmissiveIntensity: 1.25,
} as const;

const PORTAL_STYLE = {
  prize: {
    color: NEON_HEX.portalPrize,
    emissive: NEON_HEX.portalPrizeEmissive,
    emissiveIntensity: 1.15,
    litEmissiveIntensity: 1.45,
  },
  blank: {
    color: NEON_HEX.portalBlank,
    emissive: NEON_HEX.portalBlankEmissive,
    emissiveIntensity: 0.55,
    litColor: 0x62548f,
    litEmissive: 0x4b3b82,
    litEmissiveIntensity: 0.95,
  },
} as const;

interface RungVisual {
  isTwist: boolean;
  revealed: boolean;
  group: THREE.Group;
  barMaterial: THREE.MeshStandardMaterial;
  capMaterial: THREE.MeshStandardMaterial;
  flash: number;
  revealAnim: number;
}

interface EventNodeVisual {
  kind: 'boost' | 'slow';
  col: number;
  group: THREE.Group;
  ring: THREE.Mesh;
  core: THREE.Mesh;
  triggeredFlash: number;
}

interface PortalVisual {
  isBlank: boolean;
  ring: THREE.Mesh;
  padMat: THREE.MeshStandardMaterial;
  lit: boolean;
  pulse: number;
}

interface PodVisual {
  col: number;
  ring: THREE.Mesh;
  pulse: number;
}

interface RibbonTrail {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshBasicMaterial;
  positions: Float32Array;
  maxSegments: number;
}

interface MarbleVisual {
  group: THREE.Group;
  ring: THREE.Mesh;
  halo: THREE.Sprite;
  trail: RibbonTrail;
  lastTrailDist: number;
  worldPos: THREE.Vector3;
}

export class BoardView {
  public readonly boardGroup = new THREE.Group();
  public readonly runnersGroup = new THREE.Group();

  private readonly glowTexture: THREE.Texture;
  private bounds: BoardBounds = { ...DEFAULT_BOARD_BOUNDS };
  private rungMap = new Map<string, RungVisual>();
  private eventNodeMap = new Map<string, EventNodeVisual>();
  private startPods: PodVisual[] = [];
  private finishPortals: PortalVisual[] = [];
  private marbles = new Map<number, MarbleVisual>();
  private lastHighlightedId: number | null | undefined = undefined;
  private readonly activeWorldPosScratch: THREE.Vector3[] = [];

  constructor(glowTexture: THREE.Texture) {
    this.glowTexture = glowTexture;
  }

  public getBounds(): BoardBounds {
    return this.bounds;
  }

  public colToX(col: number): number {
    return (col - (this.bounds.laneCount - 1) / 2) * this.bounds.laneSpacing;
  }

  private normToY(ny: number): number {
    return this.bounds.height / 2 - ny * this.bounds.height;
  }

  public toWorldPos(col: number, ny: number, z: number = STAGE_Z.marble): THREE.Vector3 {
    return new THREE.Vector3(this.colToX(col), this.normToY(ny), z);
  }

  public getRungWorldPos(rungId: string): THREE.Vector3 | null {
    const rung = this.rungMap.get(rungId);
    return rung ? rung.group.position.clone() : null;
  }

  public getMarbleWorldPos(participantId: number): THREE.Vector3 | null {
    return this.marbles.get(participantId)?.worldPos ?? null;
  }

  public build(
    board: LadderBoard,
    participants: readonly Participant[],
    rewards: readonly Reward[],
  ): BoardBounds {
    this.clearMarbles();
    this.clearBoard();

    const n = board.laneCount;
    const laneSpacing = n <= 6 ? 2.35 : n <= 12 ? 2.05 : n <= 22 ? 1.72 : 1.48;
    const width = Math.max(4.4, (n - 1) * laneSpacing);
    const height =
      board.density === 'dense' ? 15.6 : board.density === 'sparse' ? 12.8 : 14.2;

    this.bounds = { laneCount: n, laneSpacing, width, height };
    const halfH = height / 2;

    const frameW = width + laneSpacing * 1.3;
    const frameH = height + 2.4;
    const backPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(frameW, frameH),
      new THREE.MeshBasicMaterial({
        color: 0x070c1f,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
      }),
    );
    backPlane.position.set(0, 0, STAGE_Z.backPlane);
    this.boardGroup.add(backPlane);

    const frameLine = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(frameW, frameH, 0.08)),
      new THREE.LineBasicMaterial({ color: 0x1b4bff, transparent: true, opacity: 0.48 }),
    );
    frameLine.position.set(0, 0, STAGE_Z.frame);
    this.boardGroup.add(frameLine);

    const railOuterGeom = new THREE.CylinderGeometry(0.11, 0.11, height, 12);
    const railInnerGeom = new THREE.CylinderGeometry(0.042, 0.042, height, 8);
    const railOuterMat = new THREE.MeshStandardMaterial({
      color: 0x182342,
      metalness: 0.85,
      roughness: 0.22,
      emissive: 0x08132e,
      emissiveIntensity: 0.6,
    });
    const railGlowMat = new THREE.MeshStandardMaterial({
      color: 0x1e3b6e,
      emissive: new THREE.Color(0x1f5eff),
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });

    const podRingGeom = new THREE.TorusGeometry(0.36, 0.055, 10, 26);
    const podCoreGeom = new THREE.CylinderGeometry(0.24, 0.18, 0.24, 16);
    const portalPadGeom = new THREE.CylinderGeometry(0.46, 0.52, 0.16, 20);
    const portalRingGeom = new THREE.TorusGeometry(0.48, 0.048, 10, 28);

    for (let i = 0; i < n; i++) {
      const x = this.colToX(i);
      const p = participants[i]!;
      const r = rewards[i]!;

      const railOuter = new THREE.Mesh(railOuterGeom, railOuterMat);
      railOuter.position.set(x, 0, STAGE_Z.rail);
      this.boardGroup.add(railOuter);

      const railGlow = new THREE.Mesh(railInnerGeom, railGlowMat);
      railGlow.position.set(x, 0, STAGE_Z.railGlow);
      this.boardGroup.add(railGlow);

      const podMat = new THREE.MeshStandardMaterial({
        color: p.accentHex,
        emissive: new THREE.Color(p.accentHex),
        emissiveIntensity: 1.35,
        roughness: 0.2,
        metalness: 0.4,
      });
      const podCore = new THREE.Mesh(podCoreGeom, podMat);
      podCore.position.set(x, halfH + 0.16, STAGE_Z.rail);
      this.boardGroup.add(podCore);

      const podRing = new THREE.Mesh(podRingGeom, podMat);
      podRing.rotation.x = Math.PI / 2;
      podRing.position.set(x, halfH + 0.28, STAGE_Z.rail);
      this.boardGroup.add(podRing);
      this.startPods.push({ col: i, ring: podRing, pulse: i * 0.4 });

      const style = r.isBlank ? PORTAL_STYLE.blank : PORTAL_STYLE.prize;
      const padMat = new THREE.MeshStandardMaterial({
        color: style.color,
        emissive: new THREE.Color(style.emissive),
        emissiveIntensity: style.emissiveIntensity,
        roughness: 0.25,
        metalness: 0.6,
      });
      const padMesh = new THREE.Mesh(portalPadGeom, padMat);
      padMesh.position.set(x, -halfH - 0.2, STAGE_Z.rail);
      this.boardGroup.add(padMesh);

      const portalRingMat = new THREE.MeshStandardMaterial({
        color: r.isBlank ? 0x5c4f8a : NEON_HEX.cyan,
        emissive: new THREE.Color(r.isBlank ? 0x413275 : 0x00e5ff),
        emissiveIntensity: r.isBlank ? 0.65 : 1.45,
        roughness: 0.2,
      });
      const portalRing = new THREE.Mesh(portalRingGeom, portalRingMat);
      portalRing.rotation.x = Math.PI / 2;
      portalRing.position.set(x, -halfH - 0.08, STAGE_Z.rail);
      this.boardGroup.add(portalRing);

      this.finishPortals.push({
        isBlank: r.isBlank,
        ring: portalRing,
        padMat,
        lit: false,
        pulse: i * 0.55,
      });
    }

    const rungBarGeom = new THREE.CylinderGeometry(0.068, 0.068, laneSpacing, 10);
    const capGeom = new THREE.SphereGeometry(0.145, 10, 10);

    for (const rung of board.rungs) {
      const midX = (this.colToX(rung.col) + this.colToX(rung.col + 1)) / 2;
      const wy = this.normToY(rung.y);

      const group = new THREE.Group();
      group.position.set(midX, wy, STAGE_Z.rung);

      const style = rung.isTwist ? RUNG_STYLE.twist : RUNG_STYLE.normal;
      const barMaterial = new THREE.MeshStandardMaterial({
        color: style.color,
        emissive: new THREE.Color(style.color),
        emissiveIntensity: style.emissiveIntensity,
        roughness: 0.2,
        metalness: 0.3,
      });
      const bar = new THREE.Mesh(rungBarGeom, barMaterial);
      bar.rotation.z = Math.PI / 2;
      group.add(bar);

      const capMaterial = new THREE.MeshStandardMaterial({
        color: 0x30d8ff,
        emissive: new THREE.Color(style.color),
        emissiveIntensity: RUNG_STYLE.capEmissiveIntensity,
        roughness: 0.2,
      });

      const leftCap = new THREE.Mesh(capGeom, capMaterial);
      leftCap.position.x = -laneSpacing / 2;
      group.add(leftCap);

      const rightCap = new THREE.Mesh(capGeom, capMaterial);
      rightCap.position.x = laneSpacing / 2;
      group.add(rightCap);

      if (rung.isTwist) {
        group.visible = false;
        group.scale.set(0.05, 1, 1);
      }

      this.boardGroup.add(group);
      this.rungMap.set(rung.id, {
        isTwist: rung.isTwist,
        revealed: !rung.isTwist,
        group,
        barMaterial,
        capMaterial,
        flash: 0,
        revealAnim: rung.isTwist ? 0 : 1,
      });
    }

    const boostRingGeom = new THREE.TorusGeometry(0.28, 0.042, 8, 22);
    const boostCoreGeom = new THREE.OctahedronGeometry(0.14, 0);

    for (const ev of board.trackEvents) {
      const colorHex = ev.kind === 'boost' ? NEON_HEX.gold : NEON_HEX.purple;
      const group = new THREE.Group();
      group.position.set(this.colToX(ev.col), this.normToY(ev.y), STAGE_Z.eventNode);

      const ring = new THREE.Mesh(
        boostRingGeom,
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: new THREE.Color(colorHex),
          emissiveIntensity: 1.7,
          roughness: 0.2,
        }),
      );
      group.add(ring);

      const core = new THREE.Mesh(
        boostCoreGeom,
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: new THREE.Color(colorHex),
          emissiveIntensity: 2.1,
          roughness: 0.15,
        }),
      );
      group.add(core);

      this.boardGroup.add(group);
      this.eventNodeMap.set(ev.id, {
        kind: ev.kind,
        col: ev.col,
        group,
        ring,
        core,
        triggeredFlash: 0,
      });
    }

    return this.bounds;
  }

  public flashLaunchPod(col: number): void {
    const pod = this.startPods[col];
    if (pod) pod.pulse = 4.0;
  }

  public flashRung(rungId: string, colorHex: number): void {
    const rung = this.rungMap.get(rungId);
    if (!rung) return;
    rung.flash = 1.25;
    rung.barMaterial.emissive.setHex(colorHex);
  }

  public revealTwistRung(rungId: string, animate: boolean): void {
    const rung = this.rungMap.get(rungId);
    if (!rung || rung.revealed) return;
    rung.revealed = true;
    rung.group.visible = true;
    rung.revealAnim = animate ? 0.05 : 1;
    rung.flash = 1.6;
    if (!animate) {
      rung.group.scale.set(1, 1, 1);
    }
  }

  public revealAllTwistRungs(): void {
    for (const [id, rung] of this.rungMap.entries()) {
      if (!rung.revealed) this.revealTwistRung(id, false);
    }
  }

  public flashEventNode(eventId: string): void {
    const node = this.eventNodeMap.get(eventId);
    if (node) node.triggeredFlash = 1.4;
  }

  public lightPortal(col: number, accentHex: number, isBlank: boolean): void {
    const portal = this.finishPortals[col];
    if (!portal) return;
    portal.lit = true;
    portal.pulse = 4.0;
    if (isBlank) {
      portal.padMat.color.setHex(PORTAL_STYLE.blank.litColor);
      portal.padMat.emissive.setHex(PORTAL_STYLE.blank.litEmissive);
      portal.padMat.emissiveIntensity = PORTAL_STYLE.blank.litEmissiveIntensity;
    } else {
      portal.padMat.color.setHex(accentHex);
      portal.padMat.emissive.setHex(accentHex);
      portal.padMat.emissiveIntensity = PORTAL_STYLE.prize.litEmissiveIntensity;
    }
  }

  public resetVisuals(): void {
    this.clearMarbles();
    this.lastHighlightedId = undefined;

    for (const rung of this.rungMap.values()) {
      rung.flash = 0;
      const style = rung.isTwist ? RUNG_STYLE.twist : RUNG_STYLE.normal;
      rung.barMaterial.emissive.setHex(style.color);
      rung.barMaterial.emissiveIntensity = style.emissiveIntensity;
      rung.capMaterial.emissiveIntensity = RUNG_STYLE.capEmissiveIntensity;
      if (rung.isTwist) {
        rung.revealed = false;
        rung.revealAnim = 0;
        rung.group.visible = false;
        rung.group.scale.set(0.05, 1, 1);
      }
    }

    for (const portal of this.finishPortals) {
      portal.lit = false;
      const style = portal.isBlank ? PORTAL_STYLE.blank : PORTAL_STYLE.prize;
      portal.padMat.color.setHex(style.color);
      portal.padMat.emissive.setHex(style.emissive);
      portal.padMat.emissiveIntensity = style.emissiveIntensity;
    }
  }

  public syncRunners(
    states: readonly RunnerFrameState[],
    highlightedId: number | null,
    rawDt: number,
  ): readonly THREE.Vector3[] {
    const highlightChanged = this.lastHighlightedId !== highlightedId;
    this.lastHighlightedId = highlightedId;

    const manyLanes = this.bounds.laneCount > 8;
    this.activeWorldPosScratch.length = 0;

    for (const state of states) {
      let marble = this.marbles.get(state.participant.id);
      const isNew = !marble;
      if (!marble) {
        marble = this.createMarble(state.participant, state.path.points.length + 2);
        this.marbles.set(state.participant.id, marble);
      }

      const wx = this.colToX(state.col);
      const wy = this.normToY(state.y);
      marble.worldPos.set(wx, wy, STAGE_Z.marble);
      marble.group.position.copy(marble.worldPos);

      if (state.finished) {
        marble.ring.rotation.z += rawDt * 2.2;
        marble.ring.rotation.y += rawDt * 1.4;
        marble.halo.scale.set(1.55, 1.55, 1);
      } else {
        const spinRate = state.boosted ? 14 : state.slowed ? 2 : 6.5;
        marble.ring.rotation.z += rawDt * spinRate;
        marble.ring.rotation.x += rawDt * spinRate * 0.6;
        const haloScale = state.boosted ? 2.15 : 1.55;
        marble.halo.scale.set(haloScale, haloScale, 1);
        this.activeWorldPosScratch.push(marble.worldPos);
      }

      if (isNew || highlightChanged) {
        const isFocused = highlightedId === state.participant.id;
        const isVisible = highlightedId === null || isFocused;
        marble.trail.material.opacity = isFocused
          ? 0.98
          : isVisible
            ? manyLanes
              ? 0.72
              : 0.9
            : 0.14;
        marble.trail.material.blending = isFocused
          ? THREE.AdditiveBlending
          : THREE.NormalBlending;
        marble.trail.material.needsUpdate = true;
        marble.halo.material.opacity = isVisible ? 0.82 : 0.22;
      }

      if (state.dist !== marble.lastTrailDist || isNew || highlightChanged) {
        this.updateRibbonTrail(
          marble.trail,
          state,
          highlightedId === state.participant.id,
        );
        marble.lastTrailDist = state.dist;
      }
    }

    return this.activeWorldPosScratch;
  }

  public updateAnimations(dt: number, elapsed: number): void {
    for (const pod of this.startPods) {
      pod.pulse = Math.max(0, pod.pulse - dt * 3.5);
      pod.ring.rotation.z += dt * (1.2 + pod.pulse * 2);
      const s = 1 + Math.sin(elapsed * 2.8 + pod.col * 0.7) * 0.06 + pod.pulse * 0.08;
      pod.ring.scale.setScalar(s);
    }

    for (const portal of this.finishPortals) {
      portal.pulse = Math.max(0, portal.pulse - dt * 2.5);
      portal.ring.rotation.z -= dt * (portal.lit ? 2.4 : 0.9);
      const s = 1 + (portal.lit ? Math.sin(elapsed * 5) * 0.08 : 0) + portal.pulse * 0.08;
      portal.ring.scale.setScalar(s);
    }

    for (const rung of this.rungMap.values()) {
      if (rung.revealed && rung.revealAnim < 1) {
        rung.revealAnim = Math.min(1, rung.revealAnim + dt * 5.2);
        const ease = 1 - Math.pow(1 - rung.revealAnim, 3);
        rung.group.scale.set(ease, 1 + (1 - ease) * 0.8, 1);
      }
      if (rung.flash > 0) {
        rung.flash = Math.max(0, rung.flash - dt * 2.6);
        const style = rung.isTwist ? RUNG_STYLE.twist : RUNG_STYLE.normal;
        rung.barMaterial.emissiveIntensity = style.emissiveIntensity + rung.flash * 2.4;
        rung.capMaterial.emissiveIntensity = RUNG_STYLE.capEmissiveIntensity + rung.flash * 2.0;
        if (rung.flash === 0) {
          rung.barMaterial.emissive.setHex(style.color);
        }
      }
    }

    for (const node of this.eventNodeMap.values()) {
      node.ring.rotation.z += dt * (node.kind === 'boost' ? 3.5 : -2.2);
      node.ring.rotation.x = Math.sin(elapsed * 2.5 + node.col) * 0.4;
      node.core.rotation.y += dt * 4.2;
      if (node.triggeredFlash > 0) {
        node.triggeredFlash = Math.max(0, node.triggeredFlash - dt * 3);
        node.group.scale.setScalar(1 + node.triggeredFlash * 0.55);
      } else {
        node.group.scale.setScalar(1);
      }
    }
  }

  private createMarble(participant: Participant, maxSegments: number): MarbleVisual {
    const group = new THREE.Group();

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(participant.accentHex),
      emissiveIntensity: 2.3,
      roughness: 0.1,
      metalness: 0.2,
    });
    group.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 18), coreMat));

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.032, 8, 22),
      new THREE.MeshBasicMaterial({
        color: participant.accentHex,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
      }),
    );
    ring.rotation.x = Math.PI * 0.35;
    group.add(ring);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: participant.accentHex,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.scale.set(1.55, 1.55, 1);
    group.add(halo);

    this.runnersGroup.add(group);

    // Quad-strip meshes guarantee consistent trail width because WebGL caps THREE.Line at 1px.
    const safeSegments = Math.max(4, maxSegments);
    const positions = new Float32Array(safeSegments * 6 * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setDrawRange(0, 0);

    const material = new THREE.MeshBasicMaterial({
      color: participant.accentHex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 6;
    this.runnersGroup.add(mesh);

    return {
      group,
      ring,
      halo,
      trail: { geometry, material, positions, maxSegments: safeSegments },
      lastTrailDist: -1,
      worldPos: new THREE.Vector3(),
    };
  }

  private updateRibbonTrail(
    trail: RibbonTrail,
    state: RunnerFrameState,
    highlighted: boolean,
  ): void {
    const pts = state.path.points;
    const halfW = highlighted ? 0.115 : 0.072;
    const z = highlighted ? STAGE_Z.trailHighlighted : STAGE_Z.trail;

    let segCount = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      if (state.dist <= a.dist) break;

      const ax = this.colToX(a.col);
      const ay = this.normToY(a.y);

      let bx: number;
      let by: number;
      if (state.dist >= b.dist) {
        bx = this.colToX(b.col);
        by = this.normToY(b.y);
      } else {
        const span = Math.max(1e-6, b.dist - a.dist);
        const t = (state.dist - a.dist) / span;
        bx = this.colToX(a.col + (b.col - a.col) * t);
        by = this.normToY(a.y + (b.y - a.y) * t);
      }

      if (segCount < trail.maxSegments) {
        writeRibbonSegment(trail.positions, segCount, ax, ay, bx, by, halfW, z);
        segCount++;
      }
      if (state.dist < b.dist) break;
    }

    trail.geometry.setDrawRange(0, segCount * 6);
    trail.geometry.attributes['position']!.needsUpdate = true;
  }

  private clearMarbles(): void {
    for (const marble of this.marbles.values()) {
      marble.trail.geometry.dispose();
      marble.trail.material.dispose();
      marble.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        } else if (obj instanceof THREE.Sprite) {
          obj.material.dispose();
        }
      });
    }
    this.runnersGroup.clear();
    this.marbles.clear();
  }

  private clearBoard(): void {
    const disposedGeoms = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();

    this.boardGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        if (!disposedGeoms.has(obj.geometry)) {
          obj.geometry.dispose();
          disposedGeoms.add(obj.geometry);
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!disposedMats.has(m)) {
            m.dispose();
            disposedMats.add(m);
          }
        }
      }
    });

    this.boardGroup.clear();
    this.rungMap.clear();
    this.eventNodeMap.clear();
    this.startPods = [];
    this.finishPortals = [];
  }
}

function writeRibbonSegment(
  positions: Float32Array,
  segIdx: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  halfWidth: number,
  z: number,
): void {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  if (len < 1e-5) {
    const base = segIdx * 18;
    for (let i = 0; i < 18; i++) positions[base + i] = 0;
    return;
  }

  // Slight endpoint extension overlaps perpendicular segments cleanly at 90-degree rung corners.
  const nx = (-dy / len) * halfWidth;
  const ny = (dx / len) * halfWidth;
  const ex = (dx / len) * (halfWidth * 0.75);
  const ey = (dy / len) * (halfWidth * 0.75);

  const sx = ax - ex;
  const sy = ay - ey;
  const tx = bx + ex;
  const ty = by + ey;

  const base = segIdx * 18;
  positions[base + 0] = sx - nx;
  positions[base + 1] = sy - ny;
  positions[base + 2] = z;

  positions[base + 3] = sx + nx;
  positions[base + 4] = sy + ny;
  positions[base + 5] = z;

  positions[base + 6] = tx + nx;
  positions[base + 7] = ty + ny;
  positions[base + 8] = z;

  positions[base + 9] = sx - nx;
  positions[base + 10] = sy - ny;
  positions[base + 11] = z;

  positions[base + 12] = tx + nx;
  positions[base + 13] = ty + ny;
  positions[base + 14] = z;

  positions[base + 15] = tx - nx;
  positions[base + 16] = ty - ny;
  positions[base + 17] = z;
}
