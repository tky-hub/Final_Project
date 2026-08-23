# MVPリリース前 結合・運用確認記録

## 概要

- 実施日：2026-08-23 JST
- ブランチ：`feature/release-mvp-validation`
- 対象：Issue 22
- 構成：Docker Compose（Next.js、NestJS、PostgreSQL 16、Redis 7）
- 前提：Issue 26のOpenAI実結合結果とIssue 30の都道府県検索実装を維持

検証は既存環境と分離したComposeプロジェクト`meguri_issue22`で実施した。回帰試験では
`docker-compose.validation.yml`を重ね、`OPENAI_API_KEY`を空にして実キーをコンテナへ渡していない。

## 判定

コード、DB、Compose、ビルド、単体テスト、API E2E、UI E2E、実DB・実認証スモークは合格した。
リリース前の運用作業として、検証中に値が端末出力へ展開された開発用OpenAIキーを失効・再発行し、
OpenAI Platformで利用状況と利用上限を確認すること。キー値や断片は本記録に含めない。

## DB・シード

- 空DBへ全11マイグレーションを適用した。
- `mountain_search_attributes`、`mountain_tags`を含むことを確認した。
- シードを2回実行し、重複や失敗がないことを確認した。
- 公開山118件、検索属性118件、特徴タグ37件、聖地42件、一般お知らせ1件。
- 全公開山で往復所要時間、日帰り可否、公共交通区分、根拠URL、確認日時の欠損0件。
- タグは`autumn_leaves`と`scenic_view`だけで、各タグの根拠URL・確認日時の欠損0件。
- `npm run validate:mvp-seed`を追加し、上記ルールを再実行可能にした。

## Compose・秘密情報

- `.env`と`.env.local`はGit追跡外で、`.env.example`のOpenAIキーは空欄。
- Git追跡ファイルと履歴を、OpenAIキー、AWSアクセスキー、秘密鍵の代表形式で検索し、該当なし。
- Compose構文は`docker compose ... config --quiet`で検証した。
- `docker compose config`（`--quiet`なし）は環境変数を展開して端末へ表示し得るため、秘密情報を含む環境では使用しない。
- Playwrightは検証専用profileと公式イメージを使い、本番frontendイメージへブラウザを追加していない。

## 結合・回帰結果

| 対象 | 結果 |
| --- | --- |
| Backend build | 成功 |
| Backend unit | 54スイート、291テスト成功 |
| Backend API E2E | 2スイート、9テスト成功 |
| Frontend build | 成功、18静的ページ生成 |
| Frontend unit | 31ファイル、85テスト成功 |
| Playwright MVP回帰 | 18成功、実結合専用3件は通常実行時skip |
| Playwright Compose実結合 | 3成功（ゲスト実データ検索、一般ユーザー実認証、管理者実認証・管理画面） |

Composeのモックなし疎通では、HomeとSwaggerがHTTP 200、カテゴリ3件、お知らせ1件、地図ピン118件、
静岡県検索9件（富士山を含む）、未認証管理APIがHTTP 401であることを確認した。
実キーなしのAI推薦は秘密情報を表示せず`AI_SERVICE_UNAVAILABLE`となり、通常検索へフォールバックした。
実Better Authでは一般ユーザーの管理APIをHTTP 403で拒否し、管理者は118山を取得できた。

## 手動・画面確認

- 320px幅でHomeの安全案内、一般お知らせ、通常検索・AI検索切替、検索入力、地図領域を確認した。
- キーボードで検索入力へフォーカスして文字を入力できることを確認した。
- Playwrightで320px、スマートフォン幅、PC幅の横はみ出しと主要導線を確認した。
- 読み込み中、0件、属性欠損、タグなし、外部AI障害、通常検索フォールバックを自動回帰で確認した。
- アプリ内ブラウザは安全制約によりlocalhostのAPIポートへ直接接続できないため、API連携後の表示は
  Playwrightの実Composeスモークとホスト側のモックなし疎通で補完した。

## 静的スコープ監査

- モックはテストコードだけで使用し、実結合スモークでは使用していない。
- 開発用アカウントseedは`NODE_ENV=development`限定で、通常seedや起動時には実行されない。
- TODOは将来拡張の紹介文AI用未公開クライアントだけで、MVPのControllerや画面から到達不能。
- 一般お知らせControllerはGETだけで、データ作成は通常seedのupsertだけ。書き込み画面・APIなし。
- 天気・災害連携、完全オフライン、紹介文・装備品AI処理、環境音、物理削除、監査ログのMVP導線なし。
- 山・聖地の更新は管理画面を使用し、SwaggerやDB直接操作を本番運用手順に含めない。
- フォームの`example.com`は入力例であり、利用者向けの外部リンクではない。

## Issue 26・30の継続確認

- Issue 26の実通信記録では、OpenAIによる条件抽出、DB登録値だけからの推薦、未登録山の非生成、
  条件不足・0件・認証失敗・利用制限・タイムアウト時の安全なフォールバックを確認済み。
- Issue 30の通常検索・AI推薦の都道府県条件を、単体テスト、Playwright回帰、実DBの静岡県検索で再確認した。
- 本Issueでは推薦ロジックや都道府県検索ロジックを変更していない。

## 再実行

```powershell
docker compose -p meguri_issue22 -f docker-compose.yml -f docker-compose.validation.yml config --quiet
docker compose -p meguri_issue22 -f docker-compose.yml -f docker-compose.validation.yml up --build -d
docker compose -p meguri_issue22 -f docker-compose.yml -f docker-compose.validation.yml exec -T backend npm run prisma:migrate:deploy
docker compose -p meguri_issue22 -f docker-compose.yml -f docker-compose.validation.yml exec -T backend npm run seed
docker compose -p meguri_issue22 -f docker-compose.yml -f docker-compose.validation.yml exec -T backend npm run validate:mvp-seed
docker compose -p meguri_issue22 -f docker-compose.yml -f docker-compose.validation.yml --profile validation run --rm e2e
docker compose -p meguri_issue22 -f docker-compose.yml -f docker-compose.validation.yml exec -T backend npm run seed:dev-accounts
docker compose -p meguri_issue22 -f docker-compose.yml -f docker-compose.validation.yml --profile validation run --rm release-smoke
```

`seed:dev-accounts`は隔離したローカル検証DBだけで実行し、本番環境では実行しない。
