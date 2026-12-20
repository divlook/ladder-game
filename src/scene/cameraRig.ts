import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import {
  type BoardBounds,
  COMPACT_BREAKPOINT,
  DEFAULT_BOARD_BOUNDS,
} from './constants';

const BASE_FOV = 46;
// Combined vertical space for the HUD, dock, badge rows and their clearance.
const OVERVIEW_UI_HEIGHT = 322;
const MIN_LANE_WIDTH = 18;

export class CameraRig {
  public readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;

  private lerpActive = false;
  private desiredPos = new THREE.Vector3(0, 0.75, 22);
  private desiredTarget = new THREE.Vector3(0, -0.55, 0);
  private shakeIntensity = 0;
  private readonly lastShakeOffset = new THREE.Vector3();
  private isCompact = false;
  private viewportHeight: number;
  private bounds: BoardBounds = { ...DEFAULT_BOARD_BOUNDS };

  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpLook = new THREE.Vector3();

  constructor(
    domElement: HTMLElement,
    width: number,
    height: number,
    onUserTakeover: () => void,
  ) {
    this.viewportHeight = height;
    this.isCompact = width < COMPACT_BREAKPOINT;
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, width / height, 0.2, 220);
    this.camera.position.set(0, 0.5, 22);

    this.controls = new OrbitControls(this.camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.maxDistance = 85;
    this.controls.minDistance = 5.5;
    this.controls.maxPolarAngle = Math.PI * 0.68;
    this.controls.minPolarAngle = Math.PI * 0.24;
    this.controls.minAzimuthAngle = -Math.PI * 0.36;
    this.controls.maxAzimuthAngle = Math.PI * 0.36;
    this.controls.panSpeed = 1.1;
    this.controls.rotateSpeed = 0.65;
    this.controls.addEventListener('start', () => {
      this.lerpActive = false;
      onUserTakeover();
    });
  }

  public setBounds(bounds: BoardBounds): void {
    this.bounds = bounds;
    this.syncTouchGestures();
  }

  public syncViewport(width: number, height: number, isFollowing: boolean): void {
    this.viewportHeight = height;
    this.isCompact = width < COMPACT_BREAKPOINT;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.syncTouchGestures();
    if (!isFollowing) {
      this.snapOverview();
    }
  }

  public frameOverview(): void {
    this.computeOverviewPose();
    this.lerpActive = true;
  }

  public snapOverview(): void {
    this.computeOverviewPose();
    this.lerpActive = false;
    this.shakeIntensity = 0;
    this.lastShakeOffset.set(0, 0, 0);
    this.camera.position.copy(this.desiredPos);
    this.controls.target.copy(this.desiredTarget);
    this.controls.update();
  }

  public focusX(worldX: number): void {
    this.desiredTarget.set(worldX, 0, 0);
    const dist = Math.min(24, Math.max(15, this.bounds.height * 1.25));
    this.desiredPos.set(worldX, 0.4, dist);
    this.lerpActive = true;
  }

  public addShake(intensity: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  public update(
    dt: number,
    elapsed: number,
    followState: { position: THREE.Vector3; boosted: boolean; photoFinish: boolean } | null,
  ): void {
    // Strip the prior frame's shake before OrbitControls reads camera.position to avoid drift.
    if (this.lastShakeOffset.lengthSq() > 0) {
      this.camera.position.sub(this.lastShakeOffset);
      this.lastShakeOffset.set(0, 0, 0);
    }

    const lerpSpeed = Math.min(1, dt * 5.5);

    if (followState) {
      this.lerpActive = false;
      const { position, boosted, photoFinish } = followState;
      const zoomCloser = photoFinish ? 7.2 : 10.6;
      const sideOffset = Math.sin(elapsed * 0.7) * 0.75;
      this.tmpPos.set(
        position.x + sideOffset,
        position.y + (photoFinish ? 0.55 : 1.25),
        zoomCloser,
      );
      this.tmpLook.set(position.x, position.y - 0.55, 0);

      this.camera.position.lerp(this.tmpPos, lerpSpeed);
      this.controls.target.lerp(this.tmpLook, lerpSpeed * 1.25);

      const targetFov = boosted ? BASE_FOV + 8 : photoFinish ? BASE_FOV - 6 : BASE_FOV;
      this.approachFov(targetFov, dt);
    } else {
      this.approachFov(BASE_FOV, dt);
      if (this.lerpActive) {
        this.camera.position.lerp(this.desiredPos, lerpSpeed);
        this.controls.target.lerp(this.desiredTarget, lerpSpeed);
        if (
          this.camera.position.distanceTo(this.desiredPos) < 0.08 &&
          this.controls.target.distanceTo(this.desiredTarget) < 0.08
        ) {
          this.lerpActive = false;
        }
      }
    }

    this.controls.update();

    if (this.shakeIntensity > 0.004) {
      this.lastShakeOffset.set(
        (Math.random() - 0.5) * this.shakeIntensity,
        (Math.random() - 0.5) * this.shakeIntensity,
        0,
      );
      this.camera.position.add(this.lastShakeOffset);
      this.shakeIntensity *= Math.exp(-9 * dt);
    } else {
      this.shakeIntensity = 0;
    }
  }

  private approachFov(targetFov: number, dt: number): void {
    if (Math.abs(this.camera.fov - targetFov) <= 0.05) return;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
    this.camera.updateProjectionMatrix();
  }

  private syncTouchGestures(): void {
    // Wide boards on narrow phones pan horizontally with 1 finger; compact boards allow 3D orbit.
    if (this.isCompact && this.bounds.laneCount > 7) {
      this.controls.touches = {
        ONE: THREE.TOUCH.PAN,
        TWO: THREE.TOUCH.DOLLY_ROTATE,
      };
    } else {
      this.controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };
    }
  }

  private computeOverviewPose(): void {
    const aspect = Math.max(0.4, this.camera.aspect);
    const vFovRad = THREE.MathUtils.degToRad(BASE_FOV);
    const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);

    // Reserve viewport safe area for top HUD + player badges and bottom reward badges + dock.
    const height = this.viewportHeight;
    const availableHeight = Math.max(270, height - OVERVIEW_UI_HEIGHT);
    const fitH = Math.max(
      this.bounds.height + (this.isCompact ? 9.4 : 8.6),
      this.bounds.height * height / availableHeight,
    );
    const fitW = this.bounds.width + Math.max(4.4, this.bounds.laneSpacing * 2.2);

    const distForH = fitH / (2 * Math.tan(vFovRad / 2));
    const distForW = fitW / (2 * Math.tan(hFovRad / 2));

    // Fit wide rosters inside the rails while keeping numbered badges legible.
    const laneLimit = height * this.bounds.laneSpacing / (2 * Math.tan(vFovRad / 2) * MIN_LANE_WIDTH);
    const maxReadableDist = this.isCompact ? 42 : Math.max(58, laneLimit);
    const distance = Math.min(maxReadableDist, Math.max(distForH, distForW) * 1.04);

    this.desiredTarget.set(0, -0.55, 0);
    this.desiredPos.set(0, 0.75, distance);
  }
}
