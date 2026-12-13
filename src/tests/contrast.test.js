/**
 * Guards the WCAG AA colour decisions: brand / status colours and avatar backgrounds must keep
 * at least 4.5:1 contrast for normal-size text (computed with the WCAG relative-luminance formula).
 */
import { describe, expect, test } from 'vitest';
import tailwindConfig from '../../tailwind.config.js';
import { AVATAR_COLORS, LEGACY_AVATAR_COLORS } from '../utils/constants.js';

const channel = (v) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex) => {
  const [r, g, b] = hex.match(/\w\w/g).map((x) => channel(parseInt(x, 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const { colors } = tailwindConfig.theme.extend;
const WHITE = '#FFFFFF';

describe('WCAG AA colour contrast (4.5:1)', () => {
  test.each([
    ['white text on brand buttons', WHITE, colors.brand.DEFAULT],
    ['white text on brand hover', WHITE, colors.brand.hover],
    ['brand text on white', colors.brand.DEFAULT, WHITE],
    ['brand text on brand-50 tint', colors.brand.DEFAULT, colors.brand[50]],
    ['brand-light text on the navy panels', colors.brand.light, colors.navy.DEFAULT],
    ['success text on white', colors.success.DEFAULT, WHITE],
    ['danger text on danger-50 tint', colors.danger.DEFAULT, colors.danger[50]],
    ['muted text on white', colors.muted, WHITE],
  ])('%s', (_label, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  test('white initials on every avatar colour', () => {
    for (const c of AVATAR_COLORS) expect(contrast(WHITE, c), c).toBeGreaterThanOrEqual(4.5);
  });

  test('legacy avatar colours map to accessible ones', () => {
    for (const [oldColor, newColor] of Object.entries(LEGACY_AVATAR_COLORS)) {
      expect(contrast(WHITE, oldColor)).toBeLessThan(4.5);
      expect(AVATAR_COLORS).toContain(newColor);
    }
  });
});
