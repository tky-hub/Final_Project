# 開発ドキュメント（CONTRIBUTING）

対象プロジェクト：めぐり結び

**作成日**：2026-07-15／更新：2026-07-15（Better Auth・NestJS反映）／更新：2026-07-18（Git運用ルール：Projects運用・Issueテンプレート追加）／追加更新：2026-07-18（テストルール：Jest/Supertest/Playwright/Swaggerの使い分けを明記）／確認：2026-07-20（④要件定義書v0.7と照合。関連する矛盾なし、修正不要）

---

## ① Git運用ルール

### 作業開始時
```bash
git checkout main
git pull origin main
git checkout -b feature/ブランチ名
```

### ブランチ命名規則
| プレフィックス | 用途 |
| --- | --- |
| `feature/機能名` | 機能の実装 |
| `docs/ドキュメント名` | ドキュメントのみの変更 |
| `fix/内容` | 不具合修正 |

※ ブランチ名に `#` などの記号は使わない
※ 機能名は「担当領域-内容」の形式にすると分かりやすい（例：`feature/frontend-admin-final`）

### コミットメッセージ規則
| プレフィックス | 用途 |
| --- | --- |
| `feat:` | 新機能の追加 |
| `fix:` | 不具合修正 |
| `docs:` | ドキュメントの変更 |
| `test:` | テストコードの追加・修正 |
| `refactor:` | 挙動を変えないコード整理 |
| `chore:` | ビルド・設定関連の変更 |

例：`feat: 山・聖地検索APIを追加`

### PR作成時のルール
- **直接mainにpushしない。必ずPRを作成し、PR経由でのみマージする**
- Issueの内容をコメント欄に記載する
- 末尾に `Closes #番号` を記載する
- `@aitutor-review review` でセルフレビューを受ける
- レビューが通ったらセルフマージしてOK

### マージ後の後片付け
```bash
git checkout main
git pull origin main
git branch -d ブランチ名
```

### GitHub Projectsの運用
- **Issue作成は必ずGitHub Projects（`Meguri-Musubi`）のボードから行う**（Issuesタブから直接作成するとProjectsに紐づかないため）
  - Projects画面の `+` ボタン → `Create new issue` → Repository（`ms-engineer-bc26-03/Meguri-Musubi`）を確認のうえ `Blank issue`
- 各Issueには、ボード上で以下の項目を必ず設定する
  - **担当者のアイコン**（Assignee）
  - **ラベル**（Label：担当領域・種別等）
  - **タイプ**（Type：feature／bug／docs等）
  - **優先度**（Priority）
  - **開始日**（Start date）
  - **目標完了日**（Target date）
- **タスク完了時は、Issueを必ずクローズする**（クローズし忘れると進捗が正しく可視化されないため）
- **ロードマップ機能を使用し、Start date／Target dateをもとにした全体スケジュールを可視化する**

### Issueテンプレート

```markdown
# 概要

担当機能・担当画面
（このIssueで何を行うかの簡潔な説明）

## タスク

- [ ] タスク1
- [ ] タスク2
- [ ] タスク3
- [ ] 単体テストの作成
- [ ] 品質保証の確認

## 関連Issue #番号

## ブランチ名

​```text
feature/領域-内容
​```
```

※ ブランチ名は必ず上下バッククォート3つで囲む（コピペしやすくするため）

---

## ② 環境構築の手順

### 必要なツール・バージョン
- Docker / Docker Compose
- Node.js（バージョンは`.nvmrc`等で統一予定。フロント：Next.js、バックエンド：NestJSともにNode.js上で動作）

### 起動コマンド
```bash
docker compose up              # 起動
docker compose up --build      # 再ビルドして起動（初回・package.json変更時）
docker compose down            # 停止
docker compose down -v         # 停止してDBも削除
docker compose logs backend --tail=30  # エラーログ確認
```

### マイグレーション・シードデータ
```bash
docker compose exec backend npx prisma migrate deploy   # テーブル作成（ORMは要チーム確認。Prisma/Drizzle等）
docker compose exec backend npm run seed                # テストデータ投入
docker compose exec backend npx @better-auth/cli generate  # Better Auth関連テーブルのスキーマ生成
```

### 環境変数（`.env`）の管理方針
- `.env`はGit管理外（`.gitignore`に追加済み）とし、`.env.example`にキー名のみ記載したサンプルを用意する
- MVPではStripeへ接続せず、Stripe用APIキーも設定しない。将来導入時は開発・検証環境で**テストAPIキー**を使用し、本番キーは絶対にリポジトリに含めない
- Better Authの`BETTER_AUTH_SECRET`（32文字以上の暗号化シークレット）・`BETTER_AUTH_URL`も`.env`で管理する
- Redis・DB接続情報も`.env`で管理し、開発/本番で値を切り替える

---

## ③ コーディング規約・Lint / フォーマットルール
- フロントエンド（Next.js / TypeScript）：ESLint + Prettierを使用。コミット前に自動整形する
- バックエンド（NestJS / TypeScript）：ESLint + Prettierを使用（フロントと共通の考え方でLint/フォーマットを揃える）
- 命名規則：
  - コンポーネント名はパスカルケース（例：`MountainCard`）
  - 変数・関数名はキャメルケース
  - APIエンドポイントは複数形・ケバブケース（例：`/api/sacred-mountains`）

---

## ④ ディレクトリ構成（案）

```
frontend/（Next.js）
 ├── app/                 # App Router（ページ・レイアウト・API Route）
 │   ├── (routes)/         # 画面ごとのルーティング
 │   └── api/              # Route Handler（必要な場合）
 ├── components/          # UIコンポーネント
 ├── features/            # 機能単位のコンポーネント・ロジック（山・聖地／記録／コミュニティ等）
 ├── hooks/               # カスタムフック
 ├── lib/                 # API通信・共通処理
 ├── types/               # 型定義
 └── public/              # 静的ファイル

backend/（NestJS）**【③担当が確定させる】**
 ├── src/
 │   ├── modules/
 │   │   ├── sacred-places/    # 聖地・山・装備品（③担当ドメイン。天気・災害情報は将来拡張）
 │   │   ├── posts/            # 思い出投稿・登山／聖地巡礼の記録取得（③担当ドメイン）
 │   │   ├── threads/          # コミュニティのスレッド・コメント（②担当実装、テーブル設計は③）
 │   │   ├── favorites/        # お気に入り（①担当実装）
 │   │   ├── announcements/    # お知らせ
 │   │   └── subscriptions/    # 決済・契約状態
 │   ├── auth/                 # Better Auth連携
 │   ├── ai/                   # ④のAIサービスとの内部API連携
 │   ├── common/                # 共通処理（ガード・パイプ・フィルタ・共通エラーレスポンス）
 │   └── main.ts
 ├── prisma/ or drizzle/        # ORM・マイグレーション（要チーム確認）
 └── test/                      # テストコード
```

※ バックエンドのディレクトリ構成は③担当が確定・管理する。モジュール追加時は③に確認のうえ、`modules/`配下に追加すること

※ 実装が進むにつれて随時更新する

登山・聖地巡礼の記録は独立した保存モデルを持たず、`posts`モジュールの取得・集計処理を再利用する。フロントエンドは`features/memories/`に、タイムライン、サマリー、年月フィルター、並び替え、空状態をまとめる。APIテストでは本人限定、論理削除除外、山がNULLの聖地、ユニーク集計、ページネーションを確認する。

---

## ⑤ テストルール
- 「**実装完了 = テストも書いた状態**」を完了の定義とする（前回の反省点を踏まえた運用）
- **ユニットテスト**：フロントエンド（Next.js）・バックエンド（NestJS）ともにJestを使用
- **E2E（API）テスト**：バックエンドはJest + Supertestを使用。NestJSで起動したサーバーに実際にHTTPリクエストを送り、ステータスコード・レスポンスボディ・認証（JWT等）・バリデーション・CRUD APIの動作を確認する
  ```javascript
  return request(app.getHttpServer())
    .get('/users')
    .expect(200);
  ```
- **E2E（UI）テスト**：フロントエンドはPlaywrightを使用。ブラウザを自動操作し、ログイン・画面遷移・フォーム入力等、ユーザー操作全体の動作を確認する
- **API確認（手動）**：Swagger UI（`@nestjs/swagger`）で、開発中にステータスコード・レスポンスJSON・バリデーション等を手動確認する。自動テスト（Jest/Supertest）とは別物として使い分ける
- 各Issueには、実装タスクと合わせて「テストを書く」タスクを必ず含める
- **8月第2週前後を目安に、一度早めに全体を組み合わせて動作確認する**（進行状況により柔軟に対応）

---

## ⑥ コミュニケーションルール
- 進捗・疑問点・方針変更は都度Discordで共有し、認識のズレを早期に解消する
- 仕様に迷いが生じた場合は、実装を進める前にチームに一報し、合意を得てから進める
- 設計書（PRD・DB設計書・API設計書）に変更が必要な場合は、**実装前に設計書を先に更新**してから着手する

---

## ⑦ Definition of Done（完了の定義）
以下をすべて満たした状態を「完了」とする。
- [ ] 実装がIssueの内容を満たしている
- [ ] 単体テストが書かれ、パスしている
- [ ] Swagger UI（`@nestjs/swagger`で構築。フロント/バック間の情報共有用）で実際のレスポンスを確認し、設計書と一致している
- [ ] セルフレビュー（`@aitutor-review review`）が通過している
- [ ] XSS・SQLインジェクション等、基本的なセキュリティ対策が考慮されている

---

## ⑧ セキュリティ・シークレット管理のルール
- APIキー・パスワード等は`.env`で管理し、Git管理外にする
- MVPではStripeキーを使用しない。将来導入時はテストキー／本番キーを明確に区別し、誤って本番キーを開発環境に設定またはリポジトリへコミットしないよう注意する
- Better Authの設定情報（`BETTER_AUTH_SECRET`・`BETTER_AUTH_URL`等）も`.env`で管理し、開発用／本番用で値を分ける。特に`BETTER_AUTH_SECRET`は本番用を絶対にリポジトリに含めない
- ユーザー投稿（写真・コメント等）を扱う機能は、実装時に必ずサニタイズ・バリデーション処理を入れる
- ログに個人情報・機微情報・秘密情報を出力しない。MVPはDocker Compose環境を基準とし、将来の外部公開時は環境別ログ方針を別途定める

---

## Issue作成ルール

Issueは以下のフォーマットで作成する。

### テンプレート

```markdown
# 概要
担当機能・担当画面
（このIssueで何を行うかの簡潔な説明）

## タスク
- [ ] タスク1
- [ ] タスク2
- [ ] タスク3
- [ ] 単体テストの作成
- [ ] 品質保証の確認

## ブランチ名
​```text
feature/領域-内容
​```
```

### 運用ルール
- 担当領域は、Issueのタイトルではなく**GitHub Projectsの担当者アイコン（Assignee）で表す**
- タスクには必ず「単体テストの作成」を含め、⑤テストルールの「実装完了＝テストも書いた状態」を徹底する
- ブランチ名は①のブランチ命名規則に従う（`feature/領域-内容`）
- Issueをクローズする際は、対応するPRに`Closes #番号`を記載する


---

## 参照ドキュメント

- PRD：[docs-prd.md](docs-prd.md)
- DB設計書：[docs-db-design.md](docs-db-design.md)
- API設計書（山・聖地情報担当）：[docs-api-design-mountains.md](docs-api-design-mountains.md)
- 開発ドキュメント（CONTRIBUTING）：[docs-contributing.md](docs-contributing.md)
