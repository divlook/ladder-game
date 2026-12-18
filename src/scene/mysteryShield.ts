import * as THREE from 'three';

import { MAX_LANES } from '../core/constants';
import { STAGE_Z } from './constants';

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uRevealRadius;
  uniform int uRevealCount;
  uniform vec3 uRevealPositions[${MAX_LANES}];

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    if (uOpacity <= 0.01) discard;

    // Luminance stays below UnrealBloomPass threshold (0.44) so the shield never blooms white.
    float scanline = sin(vUv.y * 140.0 - uTime * 2.6) * 0.5 + 0.5;
    float wave = sin(vUv.x * 10.0 + uTime * 1.1) * sin(vUv.y * 7.0 - uTime * 0.9);
    float diagStripe = smoothstep(0.92, 1.0, abs(sin((vUv.x * 18.0 + vUv.y * 12.0) - uTime * 0.45)));
    float gridX = smoothstep(0.97, 1.0, abs(sin(vUv.x * 32.0)));
    float gridY = smoothstep(0.975, 1.0, abs(sin(vUv.y * 20.0)));
    float grid = max(gridX, gridY);

    float edgeX = smoothstep(0.0, 0.012, vUv.x) * smoothstep(1.0, 0.988, vUv.x);
    float edgeY = smoothstep(0.0, 0.02, vUv.y) * smoothstep(1.0, 0.98, vUv.y);
    float border = 1.0 - edgeX * edgeY;

    vec3 baseColor = mix(vec3(0.018, 0.024, 0.072), vec3(0.044, 0.022, 0.11), vUv.y + wave * 0.06);
    vec3 accentColor = mix(vec3(0.0, 0.72, 0.92), vec3(0.75, 0.18, 0.9), vUv.y);
    vec3 color = baseColor + accentColor * (grid * 0.12 + diagStripe * 0.035 + scanline * 0.022 + border * 0.36);

    float minMask = 1.0;
    float rimGlow = 0.0;
    for (int i = 0; i < ${MAX_LANES}; i++) {
      if (i >= uRevealCount) break;
      float d = length(vWorldPos.xy - uRevealPositions[i].xy);
      float mask = smoothstep(uRevealRadius * 0.52, uRevealRadius, d);
      minMask = min(minMask, mask);
      float rim = smoothstep(uRevealRadius * 1.08, uRevealRadius * 0.84, d) *
                  smoothstep(uRevealRadius * 0.56, uRevealRadius * 0.84, d);
      rimGlow = max(rimGlow, rim);
    }

    color += vec3(0.06, 0.82, 0.98) * rimGlow * 0.36;

    // Pure 1.0 alpha outside radar windows guarantees zero HDR bleed-through from rungs behind.
    float alpha = minMask * uOpacity;
    if (alpha <= 0.005) discard;

    gl_FragColor = vec4(color, alpha);
  }
`;

export class MysteryShield {
  public readonly mesh: THREE.Mesh;
  private readonly material: THREE.ShaderMaterial;
  private readonly revealPositions: THREE.Vector3[];
  private targetOpacity = 0;
  private currentOpacity = 0;

  constructor(width: number, height: number) {
    this.revealPositions = Array.from(
      { length: MAX_LANES },
      () => new THREE.Vector3(),
    );

    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uRevealRadius: { value: 2.0 },
        uRevealCount: { value: 0 },
        uRevealPositions: { value: this.revealPositions },
      },
    });

    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height, 1, 1), this.material);
    // Placed just in front of highlighted trails (STAGE_Z.trailHighlighted) to minimize side parallax.
    this.mesh.position.set(0, 0, STAGE_Z.mysteryShield);
    this.mesh.renderOrder = 25;
    this.mesh.visible = false;
  }

  public resize(width: number, height: number, revealRadius: number): void {
    this.mesh.geometry.dispose();
    this.mesh.geometry = new THREE.PlaneGeometry(width, height, 1, 1);
    this.material.uniforms['uRevealRadius']!.value = revealRadius;
  }

  public setEnabled(enabled: boolean): void {
    this.targetOpacity = enabled ? 1 : 0;
  }

  public snapEnabled(enabled: boolean): void {
    this.targetOpacity = enabled ? 1 : 0;
    this.currentOpacity = this.targetOpacity;
    this.material.uniforms['uOpacity']!.value = this.currentOpacity;
    this.mesh.visible = this.currentOpacity > 0.01;
  }

  public update(
    dt: number,
    elapsed: number,
    activeMarbleWorldPositions: readonly THREE.Vector3[],
  ): void {
    const rate = this.targetOpacity > this.currentOpacity ? 14 : 7;
    this.currentOpacity +=
      (this.targetOpacity - this.currentOpacity) * Math.min(1, dt * rate);
    if (Math.abs(this.targetOpacity - this.currentOpacity) < 0.01) {
      this.currentOpacity = this.targetOpacity;
    }

    const visible = this.currentOpacity > 0.01;
    this.mesh.visible = visible;
    if (!visible) return;

    this.material.uniforms['uTime']!.value = elapsed;
    this.material.uniforms['uOpacity']!.value = this.currentOpacity;

    const count = Math.min(MAX_LANES, activeMarbleWorldPositions.length);
    this.material.uniforms['uRevealCount']!.value = count;
    for (let i = 0; i < count; i++) {
      this.revealPositions[i]!.copy(activeMarbleWorldPositions[i]!);
    }
  }
}
