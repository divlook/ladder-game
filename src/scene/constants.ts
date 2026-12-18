export const COMPACT_BREAKPOINT = 768;

export const THEME_BG_HEX = 0x050712;

export const NEON_HEX = {
  cyan: 0x00f5ff,
  magenta: 0xff2e93,
  gold: 0xffe600,
  purple: 0xb84dff,
  rungCyan: 0x00d9ff,
  portalPrize: 0xffd100,
  portalPrizeEmissive: 0xff9f00,
  portalBlank: 0x3b345c,
  portalBlankEmissive: 0x261d45,
} as const;

export const STAGE_Z = {
  backPlane: -0.58,
  frame: -0.54,
  rail: 0,
  rung: 0.03,
  railGlow: 0.095,
  eventNode: 0.16,
  trail: 0.24,
  marble: 0.3,
  trailHighlighted: 0.34,
  mysteryShield: 0.48,
} as const;

export interface BoardBounds {
  laneCount: number;
  laneSpacing: number;
  width: number;
  height: number;
}

export const DEFAULT_BOARD_BOUNDS: BoardBounds = {
  laneCount: 4,
  laneSpacing: 2.35,
  width: 7.05,
  height: 14.2,
};
