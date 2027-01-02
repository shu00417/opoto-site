// ZINE KIT（public/opotobooks/index.html）と同じ計算で、各ページの写真の位置を出す。
// 紙の上のmmで計算し、最後に「ページに対する％」へ直すので、どの画面幅でも同じ見え方になる。
export interface PhotoRef { ref: number; zoom: number; fx: number; fy: number; fs: number; fh: number; py: number; fw: number; px: number }
export interface Zine {
  settings: { format: 'a6' | 'a5'; template: 'std' | 'wa'; toji: number; tojiGap: number; margin: number; height: number; stitch?: 'yotsume' | 'koki'; thread?: keyof typeof THREADS };
  photos: { src: string; w: number; h: number }[];
  cover: { layout: string; photos: (PhotoRef | null)[] };
  spreads: { layout: string; photos: (PhotoRef | null)[] }[];
}
interface Box { i: number; fit?: boolean; x: number; y: number; w: number; h: number }
export interface Placed { src: string; box: string; img: string }
/** 1ページ分。stitch は和綴じの糸と穴（表紙は糸、ほかのページは穴だけ）のSVG */
/** open は和綴じの本文：背から糸までが隠れ、ページが糸の位置から始まる（box＝紙の位置、inner＝中身の位置） */
export interface Page { items: Placed[]; side: 'L' | 'R'; stitch?: string; open?: { box: string; inner: string } }

const SW = 297, SPINE = SW / 2, FE = 2.5, CELL = SW / 2;
export const PAGE_W = SPINE - FE;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// 和綴じの糸（ZINE KITの stitchGeom / stitchSVG と同じ描き方）。背が x = 0、単位はmm
const THREADS = { ivory: '#e8dfc8', kuro: '#2b2825', shiro: '#f3efe6', khaki: '#857a55', kon: '#232e48' } as const;
const holeX = (toji: number) => Math.min(10, (toji * 2) / 3);
function stitchSvg(H: number, toji: number, stitch: string, thread: keyof typeof THREADS, bind: 'L' | 'R', onlyHoles = false) {
  const d = holeX(toji), e = 10, step = (H - 2 * e) / 3; // 端の穴は天地から10mm、その間を三等分
  const ys = [0, 1, 2, 3].map((i) => e + i * step);
  const holes = ys.map((y) => [d, y]);
  const segs = ys.map((y) => [d, y, 0, y]);
  segs.push([d, ys[0], d, 0], [d, ys[3], d, H]);
  for (let i = 0; i < 3; i++) segs.push([d, ys[i], d, ys[i + 1]]);
  if (stitch === 'koki') [[d / 2, e / 2, 0], [d / 2, H - e / 2, H]].forEach(([x, y, edge]) => {
    holes.push([x, y]); segs.push([x, y, 0, y], [x, y, x, edge]);
  });
  const W = PAGE_W;
  const X = (x: number) => (bind === 'L' ? x : W - x).toFixed(2);
  const color = THREADS[thread] ?? THREADS.kuro;
  if (onlyHoles) {
    // 本文ページ：穴だけ。穴の中に通っている糸が少し見える
    return `<svg class="zp-stitch" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">`
      + holes.map(([x, y]) => `<circle cx="${X(x)}" cy="${y.toFixed(2)}" r=".62" fill="rgba(0,0,0,.4)"/><circle cx="${X(x)}" cy="${y.toFixed(2)}" r=".34" fill="${color}"/>`).join('')
      + '</svg>';
  }
  const lines = segs.map((s) => `<line x1="${X(s[0])}" y1="${s[1].toFixed(2)}" x2="${X(s[2])}" y2="${s[3].toFixed(2)}"/>`).join('');
  return `<svg class="zp-stitch" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">`
    + `<g stroke="rgba(0,0,0,.22)" stroke-width=".75" stroke-linecap="round" transform="translate(.12 .16)">${lines}</g>`
    + holes.map(([x, y]) => `<circle cx="${X(x)}" cy="${y.toFixed(2)}" r=".55" fill="rgba(0,0,0,.35)"/>`).join('')
    + `<g stroke="${color}" stroke-width=".55" stroke-linecap="round">${lines}</g>`
    + `<g stroke="rgba(0,0,0,.2)" stroke-width=".55" stroke-dasharray=".3 .3">${lines}</g>`
    + `<g stroke="rgba(255,255,255,.28)" stroke-width=".14" stroke-linecap="round" transform="translate(-.1 -.1)">${lines}</g>`
    + '</svg>';
}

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
    const leftFull = { x: 0, y: 0, w: wa ? S + FE : S, h: SH };
    const rightFull = wa ? { x: S - FE, y: 0, w: SW - S + FE, h: SH } : { x: S, y: 0, w: SW - S, h: SH };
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
      case 'LF': return [{ i: 0, ...leftFull }];
      case 'RF': return [{ i: 0, ...rightFull }];
      // 2枚組で片方・両方のページを全面にしたもの（ZINE KIT 2027-01 以降）
      case 'FM': return [{ i: 0, ...leftFull }, { i: 1, fit: true, ...right }];
      case 'MF': return [{ i: 0, fit: true, ...left }, { i: 1, ...rightFull }];
      case 'FF': return [{ i: 0, ...leftFull }, { i: 1, ...rightFull }];
    }
    return [];
  }

  function frame(s: Box, p: PhotoRef, a: number): Box {
    if (!s.fit) return s;
    let w = a > s.w / s.h ? s.w : s.h * a;
    let h = a > s.w / s.h ? s.w / a : s.h;
    w *= p.fs; h *= p.fs;
    if (format === 'a5') h = Math.min(s.h, h * p.fh);
    else w = Math.min(s.w, w * p.fw);
    // 上下・左右どちらの位置も効く（ZINE KIT 2027-01 以降。それ以前のファイルはもう片方が 0＝真ん中）
    const px = clamp(p.px, -1, 1), py = clamp(p.py, -1, 1);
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
    // 表紙は背が左、裏表紙は背が右
    const stitch = wa ? stitchSvg(H, toji, z.settings.stitch ?? 'yotsume', z.settings.thread ?? 'kuro', cell === 0 ? 'L' : 'R') : undefined;
    return { items: place(z.cover, side, -(cell * CELL + (CELL - PAGE_W) / 2), cell), side, stitch };
  };
  const inner = (k: number, side: 'L' | 'R'): Page => {
    // 和綴じの最初の左ページと最後の右ページは、表紙の内側（白）
    // 和綴じは、どのページにも背側に穴（左ページは右端、右ページは左端が背）
    const holes = wa ? stitchSvg(H, toji, z.settings.stitch ?? 'yotsume', z.settings.thread ?? 'kuro', side === 'L' ? 'R' : 'L', true) : undefined;
    // 和綴じは平らに開かない：背から糸までの帯（holeX）を隠す
    const f = holeX(toji) / PAGE_W;
    const open = wa ? {
      box: side === 'L' ? `left:${pc(f)}` : `right:${pc(f)}`,
      inner: `width:${pc(1 / (1 - f))};left:${side === 'L' ? '0' : pc(-f / (1 - f))}`,
    } : undefined;
    if (wa && ((k === 1 && side === 'L') || (k === n && side === 'R'))) return { items: [], side, stitch: holes, open };
    return { items: place(z.spreads[k - 1], side, side === 'L' ? -FE : -SPINE), side, stitch: holes, open };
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
  // openFrac：和綴じで本文ページから隠れる幅（ページ幅に対する割合）。のり留めは0
  return { leaves, labels, cover: leaves[0].front, pageRatio: PAGE_W / H, openFrac: wa ? holeX(toji) / PAGE_W : 0 };
}
