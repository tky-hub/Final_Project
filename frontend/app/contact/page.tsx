import Link from 'next/link';

export default function ContactPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <section className="border-gray-scale bg-gray-light rounded-3xl border p-6 shadow-sm sm:p-8">
        <p className="text-secondary text-sm font-semibold">サポート</p>
        <h1 className="text-txt-main mt-2 text-2xl font-bold">お問い合わせ</h1>
        <p className="text-txt-main/80 mt-5 leading-8">
          このMVPでは、アプリ内からのお問い合わせ送信機能は提供していません。ご意見や不具合の報告は、開発チームから案内された連絡手段をご利用ください。
        </p>

        <aside className="border-momiji/50 bg-momiji/10 mt-6 rounded-2xl border p-5">
          <h2 className="text-txt-main font-bold">緊急時のお問い合わせについて</h2>
          <p className="text-txt-main/80 mt-2 text-sm leading-7">
            遭難、事故、体調不良など緊急の連絡には本アプリを使用せず、警察・消防や現地の管理者など適切な窓口へ連絡してください。
          </p>
        </aside>

        <div className="mt-7 flex flex-wrap gap-4 text-sm font-semibold">
          <Link href="/terms" className="text-secondary underline underline-offset-4">
            利用規約・プライバシーポリシー
          </Link>
          <Link href="/" className="text-secondary underline underline-offset-4">
            Homeへ戻る
          </Link>
        </div>
      </section>
    </main>
  );
}
