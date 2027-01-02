// ZINE KITの「共有用に書き出す」で作られたHTMLから、写真と並べ方だけを取り出す。
// scripts/import-zine.mjs（サイトへの掲載）と /zine/check/（届いたファイルの確認）で共用する。
// 届いたHTMLのプログラムは動かさない。データは決まった形だけ通す。

const LAYOUTS = ['A', 'B', 'C', 'L', 'R', 'LF', 'RF', 'FM', 'MF', 'FF']; // FM・MF・FF＝2枚組の片方・両方を全面に（2027-01〜）
const num = (v, def, min, max) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);

/** @param {string} html */
export function parseZineHtml(html) {
  const m = html.match(/<script type="application\/json" id="zineData">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('ZINEのデータが見つかりません。「共有用に書き出す」で作ったファイルか確認してください');
  let d;
  try { d = JSON.parse(m[1]); } catch { throw new Error('ZINEのデータが壊れています。もう一度書き出してもらってください'); }

  if (!Array.isArray(d.photos) || d.photos.length > 200) throw new Error('写真の数が正しくありません');
  if (!Array.isArray(d.spreads) || d.spreads.length < 1 || d.spreads.length > 100) throw new Error('見開きの数が正しくありません');
  const ref = (p) => {
    if (!p) return null;
    if (!Number.isInteger(p.ref) || !d.photos[p.ref]) throw new Error('写真の番号が正しくありません');
    return {
      ref: p.ref,
      zoom: num(p.zoom, 1, 1, 20), fx: num(p.fx, 0, -1, 1), fy: num(p.fy, 0, -1, 1),
      fs: num(p.fs, 1, 0.3, 1), fh: num(p.fh, 1, 0.5, 50), py: num(p.py, 0, -1, 1), fw: num(p.fw, 1, 0.5, 50), px: num(p.px, 0, -1, 1),
    };
  };
  const pair = (a) => [ref(a?.[0]), ref(a?.[1])];
  const s = d.settings ?? {};
  const format = s.format === 'a5' ? 'a5' : 'a6';
  const settings = {
    format,
    template: s.template === 'wa' ? 'wa' : 'std',
    toji: num(s.toji, 15, 5, 30), tojiGap: num(s.tojiGap, 0, 0, 25), margin: num(s.margin, 8, 0, 25),
    height: format === 'a5' ? num(s.height, 208.5, 205, 210) : num(s.height, 103.5, 100, 105),
    // 和綴じの綴じ方と糸の色（古いKITで書き出したファイルには無いので、無ければ四つ目綴じ・黒）
    stitch: s.stitch === 'koki' ? 'koki' : 'yotsume',
    thread: ['ivory', 'kuro', 'shiro', 'khaki', 'kon'].includes(s.thread) ? s.thread : 'kuro',
  };
  const cover = { layout: /^CV:[FMW][FMW]$/.test(d.cover?.layout) ? d.cover.layout : 'CV:FF', photos: pair(d.cover?.photos) };
  const spreads = d.spreads.map((x) => {
    if (!LAYOUTS.includes(x.layout)) throw new Error(`知らないレイアウトです: ${x.layout}`);
    return { layout: x.layout, photos: pair(x.photos) };
  });
  const photos = d.photos.map((p, i) => {
    if (!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p?.data ?? '')) throw new Error(`${i + 1}枚目の写真が読めません`);
    // 元の写真の大きさ。無ければ null（使う側で実際の大きさを入れる）
    return { data: p.data, w: num(p.w, null, 1, 100000), h: num(p.h, null, 1, 100000) };
  });
  return { settings, photos, cover, spreads };
}
