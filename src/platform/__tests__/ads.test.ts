import { describe, expect, it } from 'vitest';
import { adLayout } from '../ads';

describe('adLayout', () => {
  it.each([
    [319, 844], [390, 699], [844, 390], [1920, 699],
  ])('leaves %dx%d entirely available for play', (width, height) => {
    expect(adLayout(width, height)).toEqual({});
  });

  it.each([
    [320, 700, 320, 50],
    [467, 844, 320, 50],
    [468, 844, 468, 60],
    [767, 900, 468, 60],
    [768, 850, 728, 90],
    [1366, 768, 468, 60],
    [1440, 849, 468, 60],
    [1599, 900, 728, 90],
  ])('selects a bottom banner for %dx%d', (width, height, w, h) => {
    expect(adLayout(width, height)).toEqual({ bottom: [w, h] });
  });

  it('adds only one rail and switches to the wide size at 1920px', () => {
    expect(adLayout(1600, 900)).toEqual({ bottom: [728, 90], right: [160, 600] });
    expect(adLayout(1919, 700)).toEqual({ bottom: [468, 60], right: [160, 600] });
    expect(adLayout(1920, 1080)).toEqual({ bottom: [728, 90], right: [300, 600] });
  });

  it('respects the selected placements and fails closed for invalid settings', () => {
    expect(adLayout(1920, 1080, 'bottom')).toEqual({ bottom: [728, 90] });
    expect(adLayout(1920, 1080, 'right')).toEqual({ right: [300, 600] });
    expect(adLayout(390, 844, 'right')).toEqual({});
    expect(adLayout(1920, 1080, 'off')).toEqual({});
    expect(adLayout(1920, 1080, 'invalid')).toEqual({});
  });
});
