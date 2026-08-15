'use client';

import { useEffect, useState } from 'react';
import { adminPlacesApi, adminPlacesErrorMessage } from '@/lib/api/admin-places';
import type { AdminPlaceRegistrationRequest } from '@/types/admin-place';

export function PlaceRequestsPanel() {
  const [requests, setRequests] = useState<AdminPlaceRegistrationRequest[]>([]);
  const [targetIds, setTargetIds] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  const load = async () => {
    try {
      setRequests(await adminPlacesApi.findPlaceRegistrationRequests());
    } catch (error) {
      setMessage(adminPlacesErrorMessage(error));
    }
  };

  useEffect(() => {
    let active = true;

    adminPlacesApi
      .findPlaceRegistrationRequests()
      .then((result) => {
        if (active) setRequests(result);
      })
      .catch((error: unknown) => {
        if (active) setMessage(adminPlacesErrorMessage(error));
      });

    return () => {
      active = false;
    };
  }, []);

  const review = async (
    request: AdminPlaceRegistrationRequest,
    input:
      | { status: 'approved'; approvedPlaceId: string }
      | { status: 'rejected'; rejectionReason: string },
  ) => {
    try {
      await adminPlacesApi.reviewPlaceRegistrationRequest(request.id, input);
      setMessage(`「${request.name}」を${input.status === 'approved' ? '承認' : '却下'}しました。`);
      await load();
    } catch (error) {
      setMessage(adminPlacesErrorMessage(error));
    }
  };

  return (
    <section className="mb-6 rounded-3xl bg-white p-5 shadow-sm md:p-7">
      <h2 className="font-zen-antique-soft text-2xl">未登録場所申請</h2>
      <p className="text-iwa mt-2 text-sm">
        承認時は、座標と出典を確認して山・聖地管理でマスタ登録し、そのIDを入力してください。
      </p>
      {message && (
        <p role="status" className="bg-gray-light mt-4 rounded-xl p-3 text-sm">
          {message}
        </p>
      )}
      {requests.length === 0 ? (
        <p className="text-iwa mt-5">確認待ちの申請はありません。</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {requests.map((request) => (
            <li key={request.id} className="border-gray-scale rounded-2xl border p-4">
              <h3 className="font-bold">
                {request.name}（{request.prefecture}）
              </h3>
              <p className="text-iwa text-sm">
                {request.placeType === 'mountain' ? '山' : '聖地'}・申請者 {request.requester.name}
              </p>
              {request.referenceUrl && (
                <a
                  className="text-secondary mt-1 block text-sm break-all underline"
                  href={request.referenceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  参考URL
                </a>
              )}
              {request.note && <p className="mt-2 text-sm">{request.note}</p>}
              <div className="mt-4 grid gap-2 md:grid-cols-[1fr_auto]">
                <input
                  aria-label={`${request.name}の承認済みマスタID`}
                  value={targetIds[request.id] ?? ''}
                  onChange={(e) =>
                    setTargetIds((current) => ({ ...current, [request.id]: e.target.value }))
                  }
                  placeholder="確認・登録済みマスタのUUID"
                  className="border-gray-scale rounded-xl border p-2"
                />
                <button
                  type="button"
                  disabled={!targetIds[request.id]}
                  onClick={() =>
                    void review(request, {
                      status: 'approved',
                      approvedPlaceId: targetIds[request.id],
                    })
                  }
                  className="bg-secondary text-txt-sub rounded-full px-5 py-2 disabled:opacity-50"
                >
                  承認
                </button>
              </div>
              <div className="mt-2 grid gap-2 md:grid-cols-[1fr_auto]">
                <input
                  aria-label={`${request.name}の却下理由`}
                  value={reasons[request.id] ?? ''}
                  onChange={(e) =>
                    setReasons((current) => ({ ...current, [request.id]: e.target.value }))
                  }
                  placeholder="却下理由"
                  className="border-gray-scale rounded-xl border p-2"
                />
                <button
                  type="button"
                  disabled={!reasons[request.id]}
                  onClick={() =>
                    void review(request, {
                      status: 'rejected',
                      rejectionReason: reasons[request.id],
                    })
                  }
                  className="border-momiji text-momiji rounded-full border px-5 py-2 disabled:opacity-50"
                >
                  却下
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
