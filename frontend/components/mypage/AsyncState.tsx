type StateProps = {
  title: string;
  description?: string;
};

export function LoadingState({
  title = '読み込み中です',
  description = 'しばらくお待ちください。',
}: Partial<StateProps>) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-48 flex-col items-center justify-center gap-3 text-center"
    >
      <span
        aria-hidden="true"
        className="border-gray-scale border-t-secondary size-8 animate-spin rounded-full border-4"
      />
      <div>
        <p className="text-txt-main font-semibold">{title}</p>
        <p className="text-txt-main/70 mt-1 text-sm">{description}</p>
      </div>
    </div>
  );
}

type ErrorStateProps = StateProps & {
  onRetry?: () => void;
};

export function ErrorState({ title, description, onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="border-momiji/50 bg-momiji/10 rounded-2xl border p-6 text-center">
      <p className="text-txt-main font-semibold">{title}</p>
      {description && <p className="text-txt-main/80 mt-2 text-sm">{description}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="bg-momiji text-txt-main hover:bg-momiji/80 mt-4 rounded-lg px-4 py-2 text-sm font-semibold"
        >
          もう一度試す
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, description }: StateProps) {
  return (
    <div className="border-gray-scale bg-gray-light rounded-2xl border border-dashed p-8 text-center">
      <p className="text-txt-main font-semibold">{title}</p>
      {description && <p className="text-txt-main/70 mt-2 text-sm">{description}</p>}
    </div>
  );
}
