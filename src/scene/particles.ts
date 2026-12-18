import * as THREE from 'three';

import { NEON_HEX } from './constants';

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  r: number;
  g: number;
  b: number;
  gravity: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  active: boolean;
  life: number;
  maxLife: number;
  maxScale: number;
}

const MAX_PARTICLES = 900;
const MAX_RINGS = 28;
const HIDDEN_Y = -999;

export class NeonParticleSystem {
  public readonly group = new THREE.Group();
  private readonly points: THREE.Points;
  private readonly positions = new Float32Array(MAX_PARTICLES * 3);
  private readonly colors = new Float32Array(MAX_PARTICLES * 3);
  private readonly slots: ParticleSlot[] = [];
  private readonly scratchColor = new THREE.Color();
  private cursor = 0;

  private readonly rings: ShockwaveRing[] = [];
  private ringCursor = 0;
  private readonly ringGeometry: THREE.TorusGeometry;
  private readonly pointsGeometry: THREE.BufferGeometry;
  private readonly pointsMaterial: THREE.PointsMaterial;

  constructor(glowTexture: THREE.Texture) {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.slots.push({
        active: false,
        x: 0,
        y: HIDDEN_Y,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        r: 1,
        g: 1,
        b: 1,
        gravity: 0,
      });
      this.positions[i * 3 + 1] = HIDDEN_Y;
    }

    this.pointsGeometry = new THREE.BufferGeometry();
    this.pointsGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(this.positions, 3),
    );
    this.pointsGeometry.setAttribute(
      'color',
      new THREE.BufferAttribute(this.colors, 3),
    );

    this.pointsMaterial = new THREE.PointsMaterial({
      size: 0.44,
      map: glowTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      sizeAttenuation: true,
    });

    this.points = new THREE.Points(this.pointsGeometry, this.pointsMaterial);
    this.points.frustumCulled = false;
    this.group.add(this.points);

    this.ringGeometry = new THREE.TorusGeometry(0.45, 0.045, 8, 28);
    for (let i = 0; i < MAX_RINGS; i++) {
      const material = new THREE.MeshBasicMaterial({
        color: NEON_HEX.cyan,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.ringGeometry, material);
      mesh.visible = false;
      this.group.add(mesh);
      this.rings.push({
        mesh,
        material,
        active: false,
        life: 0,
        maxLife: 0.5,
        maxScale: 2.5,
      });
    }
  }

  public emitSparks(
    origin: THREE.Vector3,
    hexColor: number,
    count = 14,
    speed = 4.2,
    gravity = -7.5,
  ): void {
    this.scratchColor.setHex(hexColor);
    const { r, g, b } = this.scratchColor;
    for (let i = 0; i < count; i++) {
      const slot = this.slots[this.cursor]!;
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const mag = speed * (0.4 + Math.random() * 0.85);

      slot.active = true;
      slot.x = origin.x;
      slot.y = origin.y;
      slot.z = origin.z;
      slot.vx = Math.sin(phi) * Math.cos(theta) * mag;
      slot.vy = Math.sin(phi) * Math.sin(theta) * mag + 1.1;
      slot.vz = Math.cos(phi) * mag * 0.7;
      slot.life = 0;
      slot.maxLife = 0.38 + Math.random() * 0.42;
      slot.r = r;
      slot.g = g;
      slot.b = b;
      slot.gravity = gravity;
    }
  }

  public emitFirework(origin: THREE.Vector3, primaryHex: number): void {
    const palette = [primaryHex, NEON_HEX.gold, NEON_HEX.cyan, NEON_HEX.magenta, 0xffffff];
    for (let i = 0; i < 65; i++) {
      const slot = this.slots[this.cursor]!;
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;

      this.scratchColor.setHex(palette[i % palette.length]!);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const mag = 3.2 + Math.random() * 5.8;

      slot.active = true;
      slot.x = origin.x;
      slot.y = origin.y + 0.35;
      slot.z = origin.z;
      slot.vx = Math.sin(phi) * Math.cos(theta) * mag;
      slot.vy = Math.abs(Math.sin(phi) * Math.sin(theta)) * mag + 3.2;
      slot.vz = Math.cos(phi) * mag * 0.7;
      slot.life = 0;
      slot.maxLife = 0.85 + Math.random() * 0.75;
      slot.r = this.scratchColor.r;
      slot.g = this.scratchColor.g;
      slot.b = this.scratchColor.b;
      slot.gravity = -6.2;
    }

    this.emitShockwave(origin, primaryHex, 3.8, 0.65, Math.PI / 2);
    this.emitShockwave(origin, NEON_HEX.gold, 2.6, 0.5, 0);
  }

  public emitShockwave(
    origin: THREE.Vector3,
    hexColor: number,
    maxScale = 2.4,
    duration = 0.45,
    rotationX = 0,
  ): void {
    const ring = this.rings[this.ringCursor]!;
    this.ringCursor = (this.ringCursor + 1) % MAX_RINGS;

    ring.active = true;
    ring.life = 0;
    ring.maxLife = duration;
    ring.maxScale = maxScale;
    ring.material.color.setHex(hexColor);
    ring.material.opacity = 0.95;
    ring.mesh.position.copy(origin);
    ring.mesh.rotation.set(rotationX, 0, 0);
    ring.mesh.scale.setScalar(0.25);
    ring.mesh.visible = true;
  }

  public clear(): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.slots[i]!.active = false;
      this.positions[i * 3 + 1] = HIDDEN_Y;
    }
    this.pointsGeometry.attributes['position']!.needsUpdate = true;

    for (const ring of this.rings) {
      ring.active = false;
      ring.mesh.visible = false;
    }
  }

  public update(dt: number): void {
    let anyActive = false;
    const drag = Math.exp(-2.1 * dt);

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const slot = this.slots[i]!;
      if (!slot.active) continue;

      slot.life += dt;
      if (slot.life >= slot.maxLife) {
        slot.active = false;
        this.positions[i * 3 + 1] = HIDDEN_Y;
        anyActive = true;
        continue;
      }

      anyActive = true;
      slot.vy += slot.gravity * dt;
      slot.vx *= drag;
      slot.vz *= drag;
      slot.x += slot.vx * dt;
      slot.y += slot.vy * dt;
      slot.z += slot.vz * dt;

      const fade = 1 - slot.life / slot.maxLife;
      const bright = fade * fade;

      const idx = i * 3;
      this.positions[idx] = slot.x;
      this.positions[idx + 1] = slot.y;
      this.positions[idx + 2] = slot.z;
      this.colors[idx] = slot.r * bright;
      this.colors[idx + 1] = slot.g * bright;
      this.colors[idx + 2] = slot.b * bright;
    }

    if (anyActive) {
      this.pointsGeometry.attributes['position']!.needsUpdate = true;
      this.pointsGeometry.attributes['color']!.needsUpdate = true;
    }

    for (const ring of this.rings) {
      if (!ring.active) continue;
      ring.life += dt;
      if (ring.life >= ring.maxLife) {
        ring.active = false;
        ring.mesh.visible = false;
        continue;
      }
      const t = ring.life / ring.maxLife;
      const easeOut = 1 - (1 - t) * (1 - t);
      ring.mesh.scale.setScalar(0.25 + easeOut * ring.maxScale);
      ring.material.opacity = (1 - t) * 0.9;
    }
  }
}
