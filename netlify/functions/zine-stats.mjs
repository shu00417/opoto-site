// みんなのZINEの閲覧数・いいね数を返す。OPOTOだけが見る集計画面（/zine/stats/）から呼ぶ。
// 合言葉は Netlify の環境変数 ZINE_STATS_PASSWORD に登録する（プログラムには書かない）。
import { getStore } from '@netlify/blobs';
import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (s) => createHash('sha256').update(s).digest();
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default async (req) => {
  const secret = globalThis.Netlify?.env.get('ZINE_STATS_PASSWORD') ?? process.env.ZINE_STATS_PASSWORD;
  if (!secret) return json({ error: 'not-configured' }, 503);
  const given = req.headers.get('x-stats-key') ?? '';
  if (!timingSafeEqual(digest(given), digest(secret))) {
    await new Promise((r) => setTimeout(r, 800)); // 総当たりで試されにくくする
    return json({ error: 'wrong' }, 401);
  }

  const today = new Date(Date.now() + 9 * 3600e3);
  const since = new Date(today.getTime() - 29 * 86400e3).toISOString().slice(0, 10); // 直近30日（今日を含む）
  const counts = {};
  const row = (slug) => (counts[slug] ??= { views: 0, views30: 0, likes: 0 });
  const store = getStore('zine-counts');
  for await (const page of store.list({ paginate: true })) {
    for (const { key } of page.blobs) {
      const [kind, slug, day] = key.split('/');
      if (kind === 'view') {
        row(slug).views++;
        if (day >= since) row(slug).views30++;
      } else if (kind === 'like') {
        row(slug).likes++;
      }
    }
  }
  return json({ counts, at: new Date().toISOString() });
};

export const config = { path: '/api/zine-stats' };
