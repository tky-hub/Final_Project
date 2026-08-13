// frontend/features/sacred-place/IntroductionSection.tsx
interface IntroductionSectionProps {
  name: string;
  description: string | null;
}

/**
 * 聖地名（大見出し）・紹介文の表示ブロック。
 */
export function IntroductionSection({ name, description }: IntroductionSectionProps) {
  return (
    <section aria-label="聖地情報" data-testid="introduction-section">
      <h1
        className="text-txt-main font-zen-antique-soft text-2xl font-bold"
        data-testid="sacred-place-heading"
      >
        {name}
      </h1>
      <p
        className="text-txt-main/90 mt-3 text-sm leading-relaxed"
        data-testid="sacred-place-description"
      >
        {description ?? '紹介文は準備中です。'}
      </p>
    </section>
  );
}
