// Programmatic WCAG 2.2 AA/AAA Contrast Verification Test (Soft-Mint Inverted Surface - Referensi.jpg)
// Validates mathematical relative luminance and contrast ratios for all Light & Dark tokens.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

function sRGBtoLin(c: number): number {
  c = c / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  hex = hex.replace('#', '');
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((char) => char + char)
      .join('');
  }
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return 0.2126 * sRGBtoLin(r) + 0.7152 * sRGBtoLin(g) + 0.0722 * sRGBtoLin(b);
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const brighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((brighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export interface ColorPairCheck {
  id: string;
  name: string;
  foreground: string;
  background: string;
  minRatio: number;
  description: string;
}

export const DESIGN_SYSTEM_COLOR_PAIRS: ColorPairCheck[] = [
  {
    id: 'SM-CONTRAST-01',
    name: 'Primary Ink on Pure White Canvas',
    foreground: '#111111',
    background: '#ffffff',
    minRatio: 7.0,
    description: '--text on --canvas',
  },
  {
    id: 'SM-CONTRAST-02',
    name: 'Primary Ink on Soft Off-White Card (#F9F9F9)',
    foreground: '#111111',
    background: '#f9f9f9',
    minRatio: 7.0,
    description: '--text on --surface',
  },
  {
    id: 'SM-CONTRAST-03',
    name: 'Primary Ink on Zebra Row Strip (#EEEEEE)',
    foreground: '#111111',
    background: '#eeeeee',
    minRatio: 7.0,
    description: '--text on --surface-row-odd',
  },
  {
    id: 'SM-CONTRAST-04',
    name: 'Muted Ink on Soft Off-White Card',
    foreground: '#5c5c5e',
    background: '#f9f9f9',
    minRatio: 4.5,
    description: '--text-muted on --surface',
  },
  {
    id: 'SM-CONTRAST-05',
    name: 'Muted Ink on Neutral Pill (#EFEFEF)',
    foreground: '#5c5c5e',
    background: '#efefef',
    minRatio: 4.5,
    description: '--text-muted on --surface-muted',
  },
  {
    id: 'SM-CONTRAST-06',
    name: 'Fresh Mint CTA & Active Nav (AAA)',
    foreground: '#0f2e17',
    background: '#9fedaa',
    minRatio: 7.0,
    description: '--accent-fg (#0F2E17) on --accent (#9FEDAA)',
  },
  {
    id: 'SM-CONTRAST-07',
    name: 'Accent Ink Link on Pure White',
    foreground: '#0f5126',
    background: '#ffffff',
    minRatio: 7.0,
    description: '--accent-ink on --canvas',
  },
  {
    id: 'SM-CONTRAST-08',
    name: 'Accent Ink on Soft Mint Tint Callout',
    foreground: '#0f5126',
    background: '#e8faec',
    minRatio: 7.0,
    description: '--accent-ink on --accent-tint',
  },
  {
    id: 'SM-CONTRAST-09',
    name: 'Mint Pill Badge (Lunas / Selesai)',
    foreground: '#0f2e17',
    background: '#9fedaa',
    minRatio: 7.0,
    description: '--badge-green-fg on --badge-green-bg (AAA)',
  },
  {
    id: 'SM-CONTRAST-10',
    name: 'Lavender Pill Badge (Antrean / Finishing)',
    foreground: '#1d1440',
    background: '#c4b5fd',
    minRatio: 7.0,
    description: '--badge-purple-fg on --badge-purple-bg (AAA)',
  },
  {
    id: 'SM-CONTRAST-11',
    name: 'Sky Cyan Pill Badge (DP / Setting / Cetak)',
    foreground: '#0b353d',
    background: '#b6ebf2',
    minRatio: 7.0,
    description: '--badge-blue-fg on --badge-blue-bg (AAA)',
  },
  {
    id: 'SM-CONTRAST-12',
    name: 'Coral Red Pill Badge (Belum Lunas)',
    foreground: '#3b080b',
    background: '#e57a7d',
    minRatio: 4.5,
    description: '--badge-orange-fg on --badge-orange-bg (AA)',
  },
  {
    id: 'SM-CONTRAST-13',
    name: 'Warm Amber Pill Badge (Siap Kirim)',
    foreground: '#3b2204',
    background: '#fde68a',
    minRatio: 7.0,
    description: '--badge-amber-fg on --badge-amber-bg (AAA)',
  },
  {
    id: 'SM-CONTRAST-14',
    name: 'Trend Up Green on Soft Card',
    foreground: '#15803d',
    background: '#f9f9f9',
    minRatio: 4.5,
    description: '--status-green-ink on --surface',
  },
  {
    id: 'SM-CONTRAST-15',
    name: 'Trend Down Coral Red on Soft Card',
    foreground: '#c23b2b',
    background: '#f9f9f9',
    minRatio: 4.5,
    description: '--status-red-ink on --surface',
  },
  {
    id: 'SM-CONTRAST-16',
    name: 'Dark Mode Primary Text on Card (#1A1E1C)',
    foreground: '#f3f5f4',
    background: '#1a1e1c',
    minRatio: 7.0,
    description: 'Dark --text on Dark --surface',
  },
  {
    id: 'SM-CONTRAST-17',
    name: 'Dark Mode Muted Text on Card (#1A1E1C)',
    foreground: '#9aa39e',
    background: '#1a1e1c',
    minRatio: 4.5,
    description: 'Dark --text-muted on Dark --surface',
  },
  {
    id: 'SM-CONTRAST-18',
    name: 'Dark Mode Mint Ink on Dark Mint Tint',
    foreground: '#9fedaa',
    background: '#1b3123',
    minRatio: 7.0,
    description: 'Dark --accent-ink on Dark --accent-tint',
  },
  {
    id: 'SM-CONTRAST-19',
    name: 'Focus Ring on White Canvas',
    foreground: '#0f5126',
    background: '#ffffff',
    minRatio: 3.0,
    description: '2px --focus-ring on white canvas',
  },
  {
    id: 'SM-CONTRAST-20',
    name: 'Interactive Control Border on White',
    foreground: '#76767a',
    background: '#ffffff',
    minRatio: 3.0,
    description: '--control-border non-text UI contrast on white',
  },
];

describe('WCAG 2.2 AA/AAA Contrast Verification Suite (Soft-Mint Referensi.jpg)', () => {
  for (const pair of DESIGN_SYSTEM_COLOR_PAIRS) {
    test(`${pair.id}: ${pair.name} (${pair.foreground} on ${pair.background}) >= ${pair.minRatio}:1`, () => {
      const ratio = contrastRatio(pair.foreground, pair.background);
      assert.ok(
        ratio >= pair.minRatio,
        `Expected ${pair.foreground} on ${pair.background} (${pair.description}) to have contrast >= ${pair.minRatio}:1, got ${ratio}:1`
      );
    });
  }
});
