/// <reference types="vite/client" />

import { getEl } from '../ui/dom';

type BannerSize = readonly [width: number, height: number];
type Layout = { bottom?: BannerSize; right?: BannerSize };

export function adLayout(width: number, height: number, placements = 'both'): Layout {
  const layout: Layout = {};
  if (width < 320 || height < 700) return layout;

  if (placements === 'both' || placements === 'bottom') {
    if (width >= 768 && height >= 850) layout.bottom = [728, 90];
    else if (width >= 468) layout.bottom = [468, 60];
    else layout.bottom = [320, 50];
  }
  if ((placements === 'both' || placements === 'right') && width >= 1600) {
    layout.right = width >= 1920 ? [300, 600] : [160, 600];
  }
  return layout;
}

export function setupAds(): void {
  const preview = import.meta.env.DEV || import.meta.env.VITE_AD_PREVIEW === 'true';
  const placements = import.meta.env.VITE_AD_PLACEMENTS || 'both';
  if (placements === 'off') return;
  const client = document.querySelector<HTMLMetaElement>('meta[name="google-adsense-account"]')?.content;
  if (!preview && (!client || location.hostname !== 'ladder.divlook.dev')) return;

  const app = getEl('app');
  const bottom = getEl('ad-bottom');
  const right = getEl('ad-right');

  function updateSlot(slot: HTMLElement, size?: BannerSize): void {
    app.toggleAttribute('data-' + slot.id, !!size);
    slot.hidden = !preview || !size;
    if (!size) return;
    const [width, height] = size;
    app.style.setProperty('--' + slot.id + '-width', width + 'px');
    app.style.setProperty('--' + slot.id + '-height', height + 'px');
    if (preview) slot.querySelector('span')!.textContent = width + ' × ' + height;
  }

  // Google places its own overlays. Never insert display units into the fixed previews.
  let requested = false;
  function update(): void {
    const layout = adLayout(app.clientWidth, app.clientHeight, placements);
    updateSlot(bottom, layout.bottom);
    updateSlot(right, layout.right);

    if (preview || requested || (!layout.bottom && !layout.right)) return;
    requested = true;
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + client;
    script.onerror = () => {
      observer.disconnect();
      updateSlot(bottom);
      updateSlot(right);
    };
    document.head.appendChild(script);
  }

  const observer = new ResizeObserver(update);
  update();
  observer.observe(app);
}
