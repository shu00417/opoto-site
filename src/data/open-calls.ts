// 公募展（参加者を募集している展示）。展示ページの「公募中の展示」に、上から順に並ぶ。
// end（会期の最終日）を過ぎたものは、次にサイトを更新したときから自動で表示されなくなる。
// 開催が決まって告知ページを作ったら、src/content/exhibitions/ に通常の展示として追加する。
export interface OpenCall {
  title: string;
  /** 表示用の会期 */
  period: string;
  /** 会期の最終日（YYYY-MM-DD）。過ぎたら一覧から外す */
  end: string;
  capacity: string;
  fee: string;
  note?: string;
}

export const openCalls: OpenCall[] = [
  { title: '日常の欠片', period: '2027.4.24 – 5.5', end: '2027-05-05', capacity: '5名', fee: '¥8,000' },
  { title: 'Prayer', period: '2027.6.5 – 6.13', end: '2027-06-13', capacity: '5名', fee: '¥8,000' },
  { title: 'たからもの', period: '2027.8.7 – 8.15', end: '2027-08-15', capacity: '7名程度', fee: '¥5,000', note: '「みんなの写真展」と同時開催' },
  { title: 'ひらく、むすぶ', period: '2027.12.25 – 2028.1.9', end: '2028-01-09', capacity: '5名', fee: '¥8,000' },
];
