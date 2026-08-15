import Link from 'next/link';

const UPDATED_AT = '2026年8月15日';

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="border-gray-scale bg-gray-light rounded-3xl border p-6 shadow-sm sm:p-8">
        <p className="text-secondary text-sm font-semibold">ご利用について</p>
        <h1 className="text-txt-main mt-2 text-2xl font-bold">利用規約・プライバシーポリシー</h1>
        <p className="text-txt-main/60 mt-2 text-sm">最終更新：{UPDATED_AT}</p>

        <div className="mt-8 space-y-8 text-sm leading-7">
          <section aria-labelledby="terms-purpose">
            <h2 id="terms-purpose" className="text-txt-main text-lg font-bold">
              1. サービスの目的
            </h2>
            <p className="text-txt-main/80 mt-2">
              めぐり結びは、登山・聖地巡礼に関する場所、投稿、コミュニティなどの参考情報を提供するMVPです。利用者は、本規約と各画面の案内を確認したうえで利用してください。
            </p>
          </section>

          <section aria-labelledby="terms-location">
            <h2 id="terms-location" className="text-txt-main text-lg font-bold">
              2. 位置解析と外部APIへの送信
            </h2>
            <p className="text-txt-main/80 mt-2">
              投稿場所は登録済みの山・聖地から利用者が選択し、そのマスタに登録された座標を地図表示と投稿の紐付けに利用します。写真のGPS情報から場所や座標を推定せず、投稿場所の選択に外部ジオコーディングAPIを使用しません。
            </p>
            <p className="text-txt-main/80 mt-2">
              AI推薦を利用した場合は、地名を含むことがある自然文の検索条件をOpenAI
              APIへ送信します。氏名、メールアドレス、写真、EXIF等メタデータをAI推薦の入力として意図的に送信しません。住所、自宅周辺など個人を特定できる情報は検索文へ入力しないでください。
            </p>
          </section>

          <section aria-labelledby="terms-photo">
            <h2 id="terms-photo" className="text-txt-main text-lg font-bold">
              3. 投稿写真とEXIF等のメタデータ
            </h2>
            <p className="text-txt-main/80 mt-2">
              投稿写真は保存前に再処理し、GPS位置情報、撮影機器情報、撮影日時などのEXIF等メタデータを除去します。ただし、写真に写り込んだ人物、住所、標識など画像自体に含まれる情報は自動で消えません。投稿前に利用者自身で確認してください。
            </p>
          </section>

          <section aria-labelledby="terms-privacy">
            <h2 id="terms-privacy" className="text-txt-main text-lg font-bold">
              4. 取得する情報と利用目的
            </h2>
            <p className="text-txt-main/80 mt-2">
              アカウント情報、公開プロフィール、投稿、お気に入り、コミュニティへの書き込み、未登録場所の申請など、機能提供に必要な情報を取得します。これらは認証、本人向け機能の提供、投稿表示、安全な運営、不具合調査のために利用します。
            </p>
            <p className="text-txt-main/80 mt-2">
              パスワードは認証基盤で管理し、公開プロフィールやコミュニティへ表示しません。公開範囲が明示された投稿、ニックネーム、自己紹介などは他の利用者に表示されます。
            </p>
          </section>

          <section aria-labelledby="terms-disclaimer">
            <h2 id="terms-disclaimer" className="text-txt-main text-lg font-bold">
              5. AI推薦・登山情報に関する免責
            </h2>
            <p className="text-txt-main/80 mt-2">
              AIによる推薦、利用者の投稿、山・聖地の説明、装備情報には誤りや古い内容が含まれる可能性があり、正確性、完全性、安全性を保証しません。本アプリは天候、災害、通行止め、登山道の状態をリアルタイムに提供するものではありません。
            </p>
            <p className="text-txt-main/80 mt-2">
              登山や移動の最終判断は利用者自身の責任で行い、出発前と現地で気象庁、自治体、道路・交通事業者、山岳管理者などの公式情報を確認してください。危険を感じた場合は計画を中止してください。
            </p>
          </section>

          <section aria-labelledby="terms-conduct">
            <h2 id="terms-conduct" className="text-txt-main text-lg font-bold">
              6. 投稿時のルール
            </h2>
            <p className="text-txt-main/80 mt-2">
              第三者の権利やプライバシーを侵害する内容、危険行為を勧める内容、虚偽情報、誹謗中傷、個人の連絡先などを投稿しないでください。運営上必要な場合、投稿を非表示または削除することがあります。
            </p>
          </section>

          <section aria-labelledby="terms-changes">
            <h2 id="terms-changes" className="text-txt-main text-lg font-bold">
              7. 内容の変更
            </h2>
            <p className="text-txt-main/80 mt-2">
              機能や運用の変更に応じて、本規約・プライバシーポリシーを更新することがあります。重要な変更は本ページなどで案内します。
            </p>
          </section>
        </div>

        <div className="mt-9 flex flex-wrap gap-4 text-sm font-semibold">
          <Link href="/contact" className="text-secondary underline underline-offset-4">
            お問い合わせ
          </Link>
          <Link href="/" className="text-secondary underline underline-offset-4">
            Homeへ戻る
          </Link>
        </div>
      </div>
    </main>
  );
}
