// みんなのZINEの「閲覧」と「いいね」を記録する。数は返さない（数は /zine/stats/ だけで見る）。
// 記録のしかた：1件ずつ別の名前で置くので、同時に押されても数がずれない。
//   閲覧   view/<ZINE>/<日付>/<端末の番号>  … 同じ端末は1日1回だけ数える
//   いいね like/<ZINE>/<端末の番号>         … 取り消すと消える
// 端末の番号は、ブラウザが作ったでたらめな文字列（個人は特定しない）。
import { getStore } from '@netlify/blobs';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ID = /^[a-z0-9-]{8,64}$/;

export default async (req) => {
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  const body = await req.json().catch(() => null);
  const { type, slug, id } = body ?? {};
  if (typeof slug !== 'string' || slug.length > 60 || !SLUG.test(slug) || typeof id !== 'string' || !ID.test(id)) {
    return new Response(null, { status: 400 });
  }
  const store = getStore('zine-counts');
  if (type === 'view') {
    const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 日本時間の日付
    await store.set(`view/${slug}/${day}/${id}`, '1');
  } else if (type === 'like') {
    await store.set(`like/${slug}/${id}`, '1');
  } else if (type === 'unlike') {
    await store.delete(`like/${slug}/${id}`);
  } else {
    return new Response(null, { status: 400 });
  }
  return new Response(null, { status: 204 });
};

export const config = { path: '/api/zine-count' };
