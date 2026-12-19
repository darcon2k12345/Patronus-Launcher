import { Unit } from './types';

export function formatMeasure(pts: number, unit: Unit): string {
  const safe = Number.isFinite(pts) ? pts : 0;
  switch (unit) {
    case 'picas': {
      const neg = safe < 0;
      const abs = Math.abs(safe);
      const p = Math.floor(abs / 12);
      const rem = Math.round((abs - p * 12) * 10) / 10;
      const remStr = Number.isInteger(rem) ? String(rem) : rem.toFixed(1);
      return `${neg ? '-' : ''}${p}p${remStr}`;
    }
    case 'pt':
      return `${Math.round(safe * 10) / 10} pt`;
    case 'in':
      return `${(safe / 72).toFixed(2)} in`;
    case 'mm':
      return `${((safe * 25.4) / 72).toFixed(1)} mm`;
  }
}

export function parseMeasure(input: string, defaultUnit: Unit): number | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  // Pica notation like "4p6" or "12p0" or "4p"
  const picaMatch = /^(-?\d+)?p(\d+(?:\.\d+)?)?$/.exec(s);
  if (picaMatch) {
    const p = picaMatch[1] ? parseFloat(picaMatch[1]) : 0;
    const pts = picaMatch[2] ? parseFloat(picaMatch[2]) : 0;
    return p < 0 ? p * 12 - pts : p * 12 + pts;
  }
  const numMatch = /^(-?\d+(?:\.\d+)?)\s*(pt|in|mm|cm|px)?$/.exec(s);
  if (!numMatch) return null;
  const val = parseFloat(numMatch[1]);
  const suffix = numMatch[2];
  if (suffix === 'pt' || suffix === 'px') return val;
  if (suffix === 'in') return val * 72;
  if (suffix === 'mm') return (val * 72) / 25.4;
  if (suffix === 'cm') return (val * 72) / 2.54;
  switch (defaultUnit) {
    case 'picas':
      return val * 12;
    case 'pt':
      return val;
    case 'in':
      return val * 72;
    case 'mm':
      return (val * 72) / 25.4;
  }
}

export function formatRulerLabel(pts: number, unit: Unit): string {
  switch (unit) {
    case 'picas': {
      const v = Math.round((pts / 12) * 10) / 10;
      return String(v);
    }
    case 'pt':
      return String(Math.round(pts));
    case 'in':
      return String(Math.round((pts / 72) * 100) / 100);
    case 'mm':
      return String(Math.round((pts * 25.4) / 72));
  }
}

export function rulerMajorStep(unit: Unit): number {
  switch (unit) {
    case 'picas':
      return 12 * 12.5; // 150pt = 12.5 picas (matches screenshot 0, 12.5, 25, 37.5, 50...)
    case 'pt':
      return 100;
    case 'in':
      return 72;
    case 'mm':
      return (20 * 72) / 25.4;
  }
}
