'use client';

import { useEffect, useState } from 'react';
import { fetchMyPlaceRegistrationRequests, PlaceRegistrationRequest } from '@/lib/api/posts';

const STATUS_LABEL = { pending: '確認待ち', approved: '承認済み', rejected: '却下' } as const;

export function PlaceRequestStatusPage() {
  const [items, setItems] = useState<PlaceRegistrationRequest[]>([]);
  const [message, setMessage] = useState('読み込み中…');

  useEffect(() => {
    fetchMyPlaceRegistrationRequests()
      .then((result) => {
        setItems(result);
        setMessage(result.length ? '' : '申請はありません。');
      })
      .catch(() => setMessage('申請状況を取得できませんでした。'));
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-zen-antique-soft text-3xl">未登録場所の申請状況</h1>
      {message && <p role="status" className="text-iwa mt-6">{message}</p>}
      <ul className="mt-6 space-y-4">
        {items.map((item) => (
          <li key={item.id} className="border-gray-scale rounded-2xl border bg-white p-4">
            <div className="flex justify-between gap-4">
              <div><h2 className="font-bold">{item.name}</h2><p className="text-iwa text-sm">{item.prefecture}・{item.placeType === 'mountain' ? '山' : '聖地'}</p></div>
              <span className="text-secondary text-sm font-bold">{STATUS_LABEL[item.status]}</span>
            </div>
            {item.rejectionReason && <p className="text-momiji mt-3 text-sm">却下理由：{item.rejectionReason}</p>}
            {item.status === 'approved' && <p className="mt-3 text-sm">登録が完了しました。投稿画面から改めて検索・選択してください。</p>}
          </li>
        ))}
      </ul>
    </main>
  );
}
