// みんなのZINEに載せる：ZINE KITの「共有用に書き出す」で作られたHTMLから、写真と並べ方だけを取り出す。
// 使い方: node scripts/import-zine.mjs <共有ファイル.html> <英数字の名前> "<題名>" "<作者名>" ["<ひとこと>"]
// 届いたHTMLそのもの（プログラムを含む）はサイトに置かない。データは決まった形だけ通す。
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import sharp from 'sharp';

const [file, slug, title, author, comment = ''] = process.argv.slice(2);
if (!file || !slug || !title || !author) {
  console.error('使い方: node scripts/import-zine.mjs <ファイル.html> <英数字の名前> "<題名>" "<作者名>" ["<ひとこと>"]');
  process.exit(1);
}
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error('名前は英小文字・数字・ハイフンだけにしてください');
if (slug === 'all') throw new Error('「all」は本棚の一覧ページ（/zine/all/）で使っているので、別の名前にしてください');
const jsonPath = `src/content/zines/${slug}.json`;
const outDir = `public/zines/${slug}`;
if (await access(jsonPath).then(() => true, () => false)) throw new Error(`${jsonPath} はすでにあります`);

const html = await readFile(file, 'utf8');
const m = html.match(/<script type="application\/json" id="zineData">([\s\S]*?)<\/script>/);
if (!m) throw new Error('ZINEのデータが見つかりません。「共有用に書き出す」で作ったファイルか確認してください');
const d = JSON.parse(m[1]);

const num = (v, def, min, max) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
const LAYOUTS = ['A', 'B', 'C', 'L', 'R', 'LF', 'RF'];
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

await mkdir(outDir, { recursive: true });
const photos = [];
let total = 0;
for (const [i, p] of d.photos.entries()) {
  const b = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(p.data ?? '');
  if (!b) throw new Error(`${i + 1}枚目の写真が読めません`);
  const name = `${String(i + 1).padStart(2, '0')}.webp`;
  const info = await sharp(Buffer.from(b[1], 'base64')).resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${outDir}/${name}`);
  total += info.size;
  photos.push({ src: `/zines/${slug}/${name}`, w: num(p.w, info.width, 1, 100000), h: num(p.h, info.height, 1, 100000) });
}
const date = new Date().toLocaleDateString('sv-SE');
await writeFile(jsonPath, JSON.stringify({ title, author, comment, date, draft: false, settings, photos, cover, spreads }, null, 1) + '\n');
console.log(`できました：写真${photos.length}枚・${(total / 1048576).toFixed(1)}MB・見開き${spreads.length}`);
