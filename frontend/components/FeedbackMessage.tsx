type FeedbackMessageProps = {
  tone: 'success' | 'error';
  children: React.ReactNode;
};

export function FeedbackMessage({ tone, children }: FeedbackMessageProps) {
  const isError = tone === 'error';

  return (
    <p
      role={isError ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-sm ${
        isError
          ? 'border-momiji/50 bg-momiji/10 text-txt-main'
          : 'border-primary bg-primary/20 text-secondary'
      }`}
    >
      {children}
    </p>
  );
}
