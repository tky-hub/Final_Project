'use client';

import { useEffect, useRef } from 'react';

type SaveConfirmDialogProps = {
  open: boolean;
  title: string;
  summary: Array<{ label: string; value: string }>;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function SaveConfirmDialog({
  open,
  title,
  summary,
  saving,
  onCancel,
  onConfirm,
}: SaveConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="save-confirm-title"
      className="m-auto max-h-[calc(100dvh-1rem)] w-[min(92vw,32rem)] overflow-y-auto rounded-3xl border-0 bg-white p-0 text-inherit shadow-2xl backdrop:bg-black/35"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) onCancel();
      }}
    >
      <div className="p-4 sm:p-6">
        <h2 id="save-confirm-title" className="font-zen-antique-soft text-xl">
          {title}
        </h2>
        <p className="text-iwa mt-2 text-sm">以下の内容で保存します。よろしいですか？</p>
        <dl className="bg-gray-light mt-5 space-y-3 rounded-2xl p-4 text-sm">
          {summary.map((item) => (
            <div key={item.label} className="grid gap-1 sm:grid-cols-[7rem_1fr] sm:gap-3">
              <dt className="text-iwa">{item.label}</dt>
              <dd className="break-words">{item.value || '未入力'}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            className="border-gray-scale rounded-full border px-5 py-2 disabled:opacity-50"
            onClick={onCancel}
            disabled={saving}
          >
            戻って修正
          </button>
          <button
            type="button"
            className="bg-secondary text-txt-sub rounded-full px-5 py-2 font-medium disabled:opacity-50"
            onClick={onConfirm}
            disabled={saving}
          >
            {saving ? '保存中…' : '保存する'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
