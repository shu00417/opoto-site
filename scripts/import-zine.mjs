// みんなのZINEに載せる：ZINE KITの「共有用に書き出す」で作られたHTMLから、写真と並べ方だけを取り出す。
// 使い方: node scripts/import-zine.mjs <共有ファイル.html> <英数字の名前> "<題名>" "<作者名>" ["<ひとこと>"]
// 届いたHTMLそのもの（プログラムを含む）はサイトに置かない。データは決まった形だけ通す。
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import sharp from 'sharp';
import { parseZineHtml } from '../src/data/zine-file.mjs';

const [file, slug, title, author, comment = ''] = process.argv.slice(2);
if (!file || !slug || !title || !author) {
  console.error('使い方: node scripts/import-zine.mjs <ファイル.html> <英数字の名前> "<題名>" "<作者名>" ["<ひとこと>"]');
  process.exit(1);
}
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error('名前は英小文字・数字・ハイフンだけにしてください');
if (slug === 'all') throw new Error('「all」は本棚の一覧ページ（/zine/all/）で使っているので、別の名前にしてください');
if (slug === 'check') throw new Error('「check」は届いたファイルの確認ページ（/zine/check/）で使っているので、別の名前にしてください');
if (slug === 'stats') throw new Error('「stats」は閲覧数・いいね数の集計ページ（/zine/stats/）で使っているので、別の名前にしてください');
const jsonPath = `src/content/zines/${slug}.json`;
const outDir = `public/zines/${slug}`;
if (await access(jsonPath).then(() => true, () => false)) throw new Error(`${jsonPath} はすでにあります`);

const html = await readFile(file, 'utf8');
const { settings, photos: source, cover, spreads } = parseZineHtml(html);

await mkdir(outDir, { recursive: true });
const photos = [];
let total = 0;
for (const [i, p] of source.entries()) {
  const name = `${String(i + 1).padStart(2, '0')}.webp`;
  const info = await sharp(Buffer.from(p.data.slice(p.data.indexOf(',') + 1), 'base64')).resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${outDir}/${name}`);
  total += info.size;
  photos.push({ src: `/zines/${slug}/${name}`, w: p.w ?? info.width, h: p.h ?? info.height });
}
const date = new Date().toLocaleDateString('sv-SE');
await writeFile(jsonPath, JSON.stringify({ title, author, comment, date, draft: false, settings, photos, cover, spreads }, null, 1) + '\n');
console.log(`できました：写真${photos.length}枚・${(total / 1048576).toFixed(1)}MB・見開き${spreads.length}`);
