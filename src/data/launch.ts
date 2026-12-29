// まだ公開していないページへの入口（メニュー・案内リンク）を出すかどうか。
// ページを公開するときに true にする。false の間は、どこからもリンクしない。

/** 「かたちに残す」（/prints/）。メニューと、撮影・ギャラリー・いまの肖像ページからの案内 */
export const printsLive = true; // 2026-12-29 公開

// いまの肖像（/studio/portrait/）と、法人・個人事業主の方へ（/studio/business/）への入口
export const newPagesLive = false; // 2026-12-29 のリニューアル公開では非公開（ページは src/pages/studio/_portrait.astro・_business.astro に退避。公開時は名前の _ を外して true に）

// ZINE KITの紹介と「みんなのZINE」（/zine/）への入口。プリントとワークショップのページからの案内
export const zineLive = true; // 2026-12-29 公開
