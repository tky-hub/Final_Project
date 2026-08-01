'use client';

import { useEffect, useId, useRef } from 'react';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = '削除する',
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClose={onClose}
      className="backdrop:bg-txt-main/50 m-auto w-[min(90vw,26rem)] rounded-3xl bg-white p-6 shadow-2xl"
    >
      <h2 id={titleId} className="text-txt-main text-xl font-bold">
        {title}
      </h2>
      <p id={descriptionId} className="text-txt-main/80 mt-3 text-sm leading-7">
        {description}
      </p>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className="border-gray-scale text-txt-main hover:bg-gray-light rounded-xl border px-4 py-2.5 disabled:opacity-50"
        >
          キャンセル
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="bg-momiji text-txt-main hover:bg-momiji/80 rounded-xl px-4 py-2.5 font-semibold disabled:opacity-50"
        >
          {busy ? '処理中…' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
