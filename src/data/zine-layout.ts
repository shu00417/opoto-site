// ZINE KIT（public/opotobooks/index.html）と同じ計算で、各ページの写真の位置を出す。
// 紙の上のmmで計算し、最後に「ページに対する％」へ直すので、どの画面幅でも同じ見え方になる。
export interface PhotoRef { ref: number; zoom: number; fx: number; fy: number; fs: number; fh: number; py: number; fw: number; px: number }
export interface Zine {
  settings: { format: 'a6' | 'a5'; template: 'std' | 'wa'; toji: number; tojiGap: number; margin: number; height: number };
  photos: { src: string; w: number; h: number }[];
  cover: { layout: string; photos: (PhotoRef | null)[] };
  spreads: { layout: string; photos: (PhotoRef | null)[] }[];
}
interface Box { i: number; fit?: boolean; x: number; y: number; w: number; h: number }
export interface Placed { src: string; box: string; img: string }
/** 1ページ分。thread は和綴じの綴じ糸の線 */
export interface Page { items: Placed[]; side: 'L' | 'R'; thread: boolean }

const SW = 297, SPINE = SW / 2, FE = 2.5, CELL = SW / 2;
export const PAGE_W = SPINE - FE;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function layoutZine(z: Zine) {
  const { margin: m, height: H, format, toji, tojiGap } = z.settings;
  const wa = z.settings.template === 'wa';
  const SH = format === 'a5' ? 210 : 105;
  const T = (SH - H) / 2;

  function slots(layout: string): Box[] {
    const L = FE, R = SW - FE, S = SPINE;
    const g = wa ? toji + tojiGap : m / 2;
    const left = { x: L + m, y: T + m, w: S - L - m - g, h: H - 2 * m };
    const right = { x: S + g, y: T + m, w: R - S - m - g, h: H - 2 * m };
    if (layout.startsWith('CV:')) {
      const ox = (CELL - PAGE_W) / 2;
      return [layout[3], layout[4]].flatMap((k, i): Box[] => {
        const x0 = i * CELL;
        if (k === 'F') return [{ i, x: x0, y: 0, w: CELL, h: SH }];
        if (k === 'M') return [{ i, fit: true, x: x0 + ox + m, y: T + m, w: PAGE_W - 2 * m, h: H - 2 * m }];
        return [];
      });
    }
    switch (layout) {
      case 'A': return [{ i: 0, fit: true, ...left }, { i: 1, fit: true, ...right }];
      case 'B': return [{ i: 0, x: 0, y: 0, w: SW, h: SH }];
      case 'C': return [{ i: 0, fit: true, x: L + m, y: T + m, w: R - L - 2 * m, h: H - 2 * m }];
      case 'L': return [{ i: 0, fit: true, ...left }];
      case 'R': return [{ i: 0, fit: true, ...right }];
      case 'LF': return [{ i: 0, x: 0, y: 0, w: wa ? S + FE : S, h: SH }];
      case 'RF': return [wa ? { i: 0, x: S - FE, y: 0, w: SW - S + FE, h: SH } : { i: 0, x: S, y: 0, w: SW - S, h: SH }];
    }
    return [];
  }

  function frame(s: Box, p: PhotoRef, a: number): Box {
    if (!s.fit) return s;
    let w = a > s.w / s.h ? s.w : s.h * a;
    let h = a > s.w / s.h ? s.w / a : s.h;
    let px = 0, py = 0;
    w *= p.fs; h *= p.fs;
    if (format === 'a5') { h = Math.min(s.h, h * p.fh); py = clamp(p.py, -1, 1); }
    else { w = Math.min(s.w, w * p.fw); px = clamp(p.px, -1, 1); }
    return { ...s, x: s.x + (s.w - w) * (px + 1) / 2, y: s.y + (s.h - h) * (py + 1) / 2, w, h };
  }

  const pc = (v: number) => `${+(v * 100).toFixed(3)}%`;
  function place(sp: Zine['cover'], side: 'L' | 'R', dx: number, only?: number): Placed[] {
    return slots(sp.layout).flatMap((s): Placed[] => {
      if (only !== undefined ? s.i !== only : s.w <= SPINE + 10 && (s.x + s.w / 2 < SPINE ? 'L' : 'R') !== side) return [];
      const p = sp.photos[s.i];
      if (!p) return [];
      const ph = z.photos[p.ref], a = ph.w / ph.h, f = frame(s, p, a);
      let W: number, Hh: number;
      if (a > f.w / f.h) { Hh = f.h * p.zoom; W = Hh * a; } else { W = f.w * p.zoom; Hh = W / a; }
      const mx = (W - f.w) / 2, my = (Hh - f.h) / 2;
      return [{
        src: ph.src,
        box: `left:${pc((f.x + dx) / PAGE_W)};top:${pc((f.y - T) / H)};width:${pc(f.w / PAGE_W)};height:${pc(f.h / H)}`,
        img: `left:${pc((-mx + p.fx * mx) / f.w)};top:${pc((-my + p.fy * my) / f.h)};width:${pc(W / f.w)};height:${pc(Hh / f.h)}`,
      }];
    });
  }

  const n = z.spreads.length;
  const coverPage = (cell: 0 | 1): Page => {
    const side = cell === 0 ? 'R' : 'L';
    return { items: place(z.cover, side, -(cell * CELL + (CELL - PAGE_W) / 2), cell), side, thread: false };
  };
  const inner = (k: number, side: 'L' | 'R'): Page => {
    // 和綴じの最初の左ページと最後の右ページは、表紙の内側（白）
    if (wa && ((k === 1 && side === 'L') || (k === n && side === 'R'))) return { items: [], side, thread: false };
    return { items: place(z.spreads[k - 1], side, side === 'L' ? -FE : -SPINE), side, thread: wa };
  };
  // めくる紙：表が右ページ、裏が次の左ページ
  const leaves = Array.from({ length: n + 1 }, (_, i) => ({
    front: i === 0 ? coverPage(0) : inner(i, 'R'),
    back: i === n ? coverPage(1) : inner(i + 1, 'L'),
  }));
  const labels = Array.from({ length: n + 2 }, (_, k) =>
    k === 0 ? '表紙' : k === n + 1 ? '裏表紙'
      : wa ? (k === 1 ? '1ページ' : k === n ? `${2 * (k - 1)}ページ` : `${2 * (k - 1)}–${2 * (k - 1) + 1}ページ`)
      : `${k} / ${n}`);
  return { leaves, labels, cover: leaves[0].front, pageRatio: PAGE_W / H };
}
