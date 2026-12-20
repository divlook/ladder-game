import * as THREE from 'three';
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js';

const BACKGROUND = 1;

/** Draw the stars and floor beyond the playable viewport without shifting the HUD projections. */
export class StagePass extends Pass {
  private readonly viewport = new THREE.Vector4();
  private readonly screen = new THREE.Vector2();

  constructor(
    private readonly scene: THREE.Scene,
    private readonly camera: THREE.PerspectiveCamera,
    background: THREE.Group,
  ) {
    super();
    this.needsSwap = false;
    background.traverse((node) => node.layers.set(BACKGROUND));
    for (const light of scene.children) {
      if (light instanceof THREE.Light) light.layers.enable(BACKGROUND);
    }
  }

  public resize(screen: HTMLElement, controls: HTMLElement): void {
    this.screen.set(screen.clientWidth, screen.clientHeight);
    const bottom = screen.clientHeight - controls.offsetTop - controls.clientHeight;
    this.viewport.set(controls.offsetLeft, bottom, controls.clientWidth, controls.clientHeight);
  }

  public override render(
    renderer: THREE.WebGLRenderer,
    _writeBuffer?: THREE.WebGLRenderTarget,
    readBuffer?: THREE.WebGLRenderTarget,
  ): void {
    const { scene, camera, screen, viewport } = this;
    const { x, y, width, height } = viewport;
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer ?? null);

    if (width === screen.x && height === screen.y) {
      camera.layers.enable(BACKGROUND);
      renderer.render(scene, camera);
      return;
    }

    // Expand the same camera frustum for the background, then confine gameplay to the centre.
    camera.layers.set(BACKGROUND);
    const top = screen.y - y - height;
    camera.setViewOffset(width, height, -x, -top, screen.x, screen.y);
    renderer.render(scene, camera);
    camera.clearViewOffset();
    camera.layers.set(0);

    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setViewport(viewport);
    renderer.render(scene, camera);
    renderer.setViewport(0, 0, screen.x, screen.y);
    renderer.autoClear = autoClear;
  }
}
