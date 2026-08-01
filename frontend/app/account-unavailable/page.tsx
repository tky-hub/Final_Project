import Link from 'next/link';

export default function AccountUnavailablePage() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-7rem)] max-w-lg items-center px-4 py-12">
      <section className="border-momiji/50 bg-gray-light w-full rounded-3xl border p-8 text-center">
        <h1 className="text-txt-main text-2xl font-bold">このアカウントは利用できません</h1>
        <p className="text-txt-main/80 mt-4 leading-7">
          退会済み、または現在利用できないアカウントです。心当たりがない場合は、運営へお問い合わせください。
        </p>
        <Link
          href="/"
          className="bg-secondary text-txt-sub hover:bg-secondary/90 mt-7 inline-flex rounded-xl px-5 py-3 font-semibold"
        >
          トップページへ戻る
        </Link>
      </section>
    </main>
  );
}
