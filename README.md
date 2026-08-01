# めぐり結び

最終課題用プロジェクトのドキュメントです。
※全担当の基本設計書が完成し、大部分が確定済みです。残る未確定事項は末尾を参照してください。

## 企画

### Issue

- **誰の課題？**：アニメ・マンガの舞台となった山を訪れたい聖地巡礼者
- **なにに困っている？**：聖地が本格的な登山を要する山岳地帯にあるケースがあり、装備不足や情報不足による遭難・事故のリスクがある。また、聖地情報と登山情報（コースタイム・装備・天候）が別々のサービスに分散しており、まとめて確認できない
- **本来はどうあるべき？**：遭難や事故なく、安全に聖地を回れる状態であるべき
- **既存のソリューションは？**：
  - [みんなでつくる聖地巡礼マップ](https://geo-news.jp/archives/7898)：聖地の可視化・投稿はできるが、登山の安全情報（装備・コースタイム等）とは連携していない
  - [聖地巡礼マップ](https://seichimap.jp/)：聖地情報のデータベースとしては充実しているが同上
  - YAMAP等の登山者向けサービスは存在するが、聖地巡礼コミュニティに特化しておらず、仲間づくりの面で弱い（声をかけても返事がない等）
- **その課題が解決されたらいくら払う？**：xxxx 円 / 月（**未回答・継続要検討**）

### Solution

- **どうやって解決する？**：アニメ聖地情報と登山・安全情報（標高、コースタイム、装備品、天気、災害・通行止め情報）を一体化して提供し、あわせて写真を地図にマッピングして共有できる、聖地巡礼特化のコミュニティ機能を持たせる。あわせて、現地に行けない人向けに環境音による疑似体験コンテンツを提供する
- **実現できたら実際に解決できる？**：xxxx（要検証・未確定）
- **優位性は？**：聖地巡礼特化のサービスと登山情報サービスが分断されている中、両者を一画面で提供できる点、および聖地巡礼に特化した「仲間を作りやすいコミュニティ機能」
- **デメリットや副作用はある？**：xxxx（要検討。例：情報の正確性担保、ユーザー投稿情報の信頼性など）
- **デメリットと天秤にかけてもこのソリューションを使うべき？**：(Yes / No)（未確定）
- **収益モデルの方向性**：霊山・パワースポットは無料の情報源が既に豊富なため差別化しにくい一方、アニメ・映画ファンは好きな作品のためなら支出する傾向がある。**アニメ・映画を入口にライトな山・自然体験を掛け合わせる**ことで、既存の聖地巡礼サービス・登山アプリのどちらとも異なる立ち位置を作る方針（PRD参照）

## 開発体制・役割分担

| 担当 | 役割 |
| --- | --- |
| ① | リーダー、フロントエンド全般、バッジ図鑑（フロント・バックエンド）、お気に入り機能（`favorite_mountains`） |
| ② | コミュニティ機能・ユーザー認証（フルスタック）。`threads`／`comments`の実装、マイページのプロフィール編集含む |
| ③ | 山・聖地巡礼情報＋DB（フルスタック）。DB設計全体の管理、天気APIとのキャッシュ連携 |
| ④ | マッピング機能（マップ・投稿連携）＋AIバックエンド |

> Seedデータの地域分担：②＝関東以北／③＝中部・関西／①＝九州（選定基準は④が提案）。件数は**15〜20件**を目安とする。

## 技術スタック

- **フロントエンド**：Next.js（App Router想定）、Tailwind CSS
- **バックエンド**：NestJS
- **DB**：PostgreSQL（19テーブル構成。Better Auth管理の`user`/`session`/`account`/`verification`を含む）
- **ORM**：Prisma
- **キャッシュ**：Redis（天気情報を`weather:{mountain_id}`で1時間TTLキャッシュ）
- **認証**：Better Auth（`/api/auth/sign-up`・`sign-in`・`sign-out`・`session`に統一確定）
- **決済**：Stripe（`subscriptions`テーブルで契約状態を管理。カード情報等の機微情報はDBに保持しない）
- **画像保存**：クラウドオブジェクトストレージ想定（DBにはURLとメタデータのみ保持）
- **主な外部連携**：Annict API（作品情報）、mountix API（山岳データ）、Google Maps Platform（地図・ジオコーディング）、気象庁データ系（天気予報・公式JSON採用確定、OpenWeatherMap等は不採用）
- **AI**：開発初期はGPT-5-nano、精度検証を経てClaude Haikuへの移行を検討（AI設計書参照）
- **デプロイ**：Vercel / Render / Railway 等を想定
- **エラーレスポンス形式・エンドポイント命名規則**：全担当で統一確定（下記参照）

### 全担当共通で確定した規約

- エラーレスポンス形式：`{ "error": { "code", "message", "details" } }`
- アカウント種別カラム名：`role`（将来の管理者機能実装時に追加。現時点では`user`テーブルに持たせない）
- 決済情報：`subscriptions`テーブルに一本化
- エンドポイント命名：`/api/*`プレフィックスに統一（聖地情報は`/api/sacred-places`、コミュニティは`/api/community/*`）
- 管理者画面：全担当共通でMVP対象外・将来拡張

## アーキテクチャ概要

各担当の設計書で確定している技術要素をもとにした簡易構成図。実装が進み次第、より詳細なC4図等に差し替える。

```mermaid
flowchart TB
    subgraph Client["クライアント"]
        Browser["ブラウザ（スマホ想定）"]
    end

    subgraph Frontend["フロントエンド：Next.js（Vercel等）"]
        FE["App Router"]
    end

    subgraph Backend["バックエンド：NestJS（Render等）"]
        API["REST API"]
        AuthModule["auth（Better Auth連携）"]
        SacredPlaces["sacred-places（③）"]
        Posts["posts（③）"]
        Threads["threads（②）"]
        Badges["badges / favorites（①）"]
        Announcements["announcements"]
        Subscriptions["subscriptions"]
        AIModule["ai（④：LLM連携）"]
        Common["common（共通エラー・ページネーション）"]
    end

    subgraph Data["データストア"]
        PG[("PostgreSQL")]
        Redis[("Redis（天気キャッシュ 等）")]
        ObjectStorage[("オブジェクトストレージ（画像）")]
    end

    subgraph External["外部サービス"]
        BetterAuth["Better Auth（DB内認証テーブル）"]
        Stripe["Stripe（決済）"]
        Annict["Annict API"]
        Mountix["mountix API"]
        GoogleMaps["Google Maps Platform"]
        JMA["気象庁データ系"]
        LLM["GPT-5-nano → Claude Haiku（将来）"]
    end

    Browser --> FE
    FE -->|REST/JSON| API
    API --> AuthModule
    API --> SacredPlaces
    API --> Posts
    API --> Threads
    API --> Badges
    API --> Announcements
    API --> Subscriptions
    API --> AIModule
    API --> Common

    AuthModule --> BetterAuth
    AuthModule --> PG
    SacredPlaces --> PG
    Posts --> PG
    Posts --> ObjectStorage
    Threads --> PG
    Badges --> PG
    Announcements --> PG
    Subscriptions --> PG
    Subscriptions --> Stripe

    SacredPlaces --> Redis
    SacredPlaces --> Mountix
    SacredPlaces --> JMA
    SacredPlaces --> Annict

    AIModule --> LLM
    AIModule -->|紹介文/持ち物リスト/お知らせ下書き| SacredPlaces
    Posts -->|座標マッピング依頼| AIModule
    AIModule --> GoogleMaps
```

**補足**：
- `AIModule`（④担当）は、③担当の`sacred-places`/`posts`ドメインに対して、AI生成結果（紹介文・持ち物リスト・お知らせ下書き・座標）を内部APIで受け渡す（③のAPI設計書3-5参照）
- Better Authは外部サービスではなく、DB内に認証テーブル（`user`/`session`/`account`/`verification`）を自動生成するライブラリとして組み込む
- Redisは天気キャッシュ（`weather:{mountain_id}`、TTL1時間）専用。オフライン対応はフロント側のローカルキャッシュで別途対応する（DB設計書6章参照）

## ディレクトリ構成

```
.
├── frontend/   # フロントエンドアプリケーション（Next.js / App Router）
├── backend/    # バックエンドアプリケーション（NestJS）
└── docs/       # 企画・要件・各種設計ドキュメント
```

### backend/ 内部構成（③が確定・管理）

```
backend/
 ├── src/
 │   ├── modules/
 │   │   ├── sacred-places/    # 聖地・山・装備品・天気（③担当ドメイン）
 │   │   ├── posts/            # 思い出投稿・バッジ判定連携（③担当ドメイン）
 │   │   ├── threads/          # コミュニティのスレッド・コメント（②担当実装、テーブル設計は③）
 │   │   ├── badges/           # バッジ図鑑（①担当実装）
 │   │   ├── favorites/        # お気に入り（①担当実装）
 │   │   ├── announcements/    # お知らせ
 │   │   └── subscriptions/    # 決済・契約状態
 │   ├── auth/                 # Better Auth連携
 │   ├── ai/                   # ④のAIサービスとの内部API連携
 │   ├── common/                # 共通処理（ガード・パイプ・フィルタ・共通エラーレスポンス）
 │   └── main.ts
 ├── prisma/ or drizzle/        # ORM・マイグレーション（要チーム確認）
 └── test/
```

> モジュール追加時は③に確認のうえ`modules/`配下に追加すること。

## 開発の始め方

### 必要なツール・バージョン

- Docker / Docker Compose
- Node.js（バージョンは`.nvmrc`等で統一予定。フロント・バックエンドともNode.js上で動作）

### 起動コマンド

```bash
docker compose up              # 起動
docker compose up --build      # 再ビルドして起動（初回・package.json変更時）
docker compose down            # 停止
docker compose down -v         # 停止してDBも削除
docker compose logs backend --tail=30  # エラーログ確認
```

### マイグレーション・シードデータ・認証スキーマ生成

```bash
docker compose exec backend npx prisma migrate deploy      # テーブル作成（ORMは要チーム確認）
docker compose exec backend npm run seed                   # テストデータ投入（15〜20件目安）
docker compose exec backend npx @better-auth/cli generate  # Better Auth関連テーブルのスキーマ生成
```

### 環境変数（`.env`）の管理方針

- `.env`はGit管理外（`.gitignore`に追加済み）とし、`.env.example`にキー名のみ記載したサンプルを用意する
- Stripeは開発中は**テストAPIキー**を使用し、本番キーは絶対にリポジトリに含めない
- Better Authの`BETTER_AUTH_SECRET`（32文字以上）・`BETTER_AUTH_URL`も`.env`で管理する
- Redis・DB接続情報も`.env`で管理し、開発/本番で値を切り替える
- ④担当分（Google Maps・Annict・GPT-5-nano・S3等）も同様に`.env`で管理

## 環境構成

要件定義書10章で「開発環境・ステージング環境・本番環境を分離する」とだけ定められており、詳細な構成定義がなかったため、現時点で確定している情報をもとに叩き台を作成する。

| 項目 | 開発環境（Local） | ステージング環境 | 本番環境 |
| --- | --- | --- | --- |
| 目的 | 各自の手元での開発・動作確認 | 統合確認・8月第2週の早期結合確認・発表前の最終チェック | 本番リリース・発表 |
| フロントエンド | `docker compose up`でローカル起動（Next.js dev server） | Vercel（Preview / Staging環境） | Vercel（Production） |
| バックエンド | `docker compose up`でローカル起動（NestJS） | Render/Railway等（Staging用インスタンス） | Render/Railway等（Production用インスタンス） |
| DB | Docker Compose内のPostgreSQLコンテナ（使い捨て可） | ステージング専用のPostgreSQLインスタンス（本番と分離） | 本番用PostgreSQLインスタンス |
| キャッシュ | Docker Compose内のRedisコンテナ | ステージング用Redisインスタンス | 本番用Redisインスタンス |
| 認証 | Better Auth（テスト用`BETTER_AUTH_SECRET`） | Better Auth（ステージング用シークレット） | Better Auth（本番用シークレット。Git管理外で厳重管理） |
| 決済 | Stripeテストキー | Stripeテストキー | Stripe本番キー（開発中は使用しない） |
| 外部API | 各API開発者向けキー（Annict/Google Maps/mountix/気象庁は無料枠） | 開発環境と同一キーを流用可（レート制限に注意） | 本番用に別キー発行を推奨（レート制限・利用規約の観点） |
| シードデータ | 15〜20件の聖地データ＋テスト用ユーザーを投入 | 本番相当のシードデータを投入して結合確認 | 実データ（シード＋実際の投稿） |
| ログ出力 | 詳細ログ（デバッグ用） | 開発と本番の中間（要方針決定） | エラー中心・個人情報を含まないログのみ（CONTRIBUTING⑧参照） |
| デプロイトリガー | 手動（各自のローカル） | `main`ブランチへのマージ、または専用stagingブランチ（**要チーム確認**） | タグ付けリリース or 手動承認（**要チーム確認**） |

**現時点で未確定な点**：
- ステージング・本番へのデプロイフロー（自動デプロイかどうか、承認プロセスの有無）
- ステージング環境のURL・ドメイン
- 本番環境のドメイン取得・SSL証明書の手配
- ステージング/本番でのDBマイグレーション実行タイミングと手順（`prisma migrate deploy`をCI経由で実行するか等）
- 本番用の外部APIキー・Stripe本番キーの発行タイミングと管理者
- ログ・エラーモニタリングツールの選定（Sentry等の導入有無）

> 上記は要件定義書・CONTRIBUTING・PRDの確定情報から組み立てた叩き台。実際のホスティング契約・ドメイン取得等が決まり次第、具体的な値に更新する。



### 企画・要件

- [PRD](./docs/PRD.md)：プロジェクト概要・背景・目的・対象ユーザー（ペルソナ3案・2案に絞り込み予定）・スコープ・技術要件・マイルストーンを記載
- [要件定義書](./docs/要件定義書.md)：目的・ターゲット・機能要件（**FR-001〜FR-011**）・非機能要件・画面一覧・データ要件・外部API/決済/インフラ検討メモまで記載（**v0.8・確定版**）
- [確認事項まとめ](./docs/確認事項まとめ.md)：未確定・要相談事項を優先度別に一覧化したドキュメント（最新版）

参考：[要件と仕様の違い](https://korogaruomochi.com/the-difference-and-importance-of-requirements-and-specifications/)

### 設計

- [DB 設計](./docs/DB設計.md)：**確定版**。全19テーブル（Better Auth管理4テーブル含む）。データの基本単位は「聖地（`site_id`）」、バッジは1聖地＝1バッジ（`site_id`基準）、お気に入りは山単位（`favorite_mountains`）、環境音再生用に`ambient_sounds`を新設
- [API 設計](./docs/API設計.md)：**確定版（v0.9）**。④担当領域（認証・聖地情報参照・マッピング・お知らせ・バッジ参照・会員プラン参照・コミュニティ参照）まで整理済み。④担当分の実装Issueは`#68`〜`#82`で起票済み
- [API設計書（山・聖地情報担当）](./docs/API設計書_山聖地情報担当.md)：③担当作成。聖地・山情報のCRUD、天気キャッシュ連携（Redis）、AI連携インターフェース（④からの紹介文・持ち物リスト・お知らせ下書きの受け取り）を定義。画面・ボタン単位のAPI対応表あり
- [AI 設計](./docs/AI設計書.md)：**確定版（v0.9）**。AIの用途を①座標マッピング＋山・聖地の説明文表示、②お知らせ・ニュース表示、③装備品情報の整形表示の3つに整理・確定。生成方式（事前生成＋人手レビュー）・情報源（RAG方式）・対象件数・実装モデル（GPT-5-nano→Claude Haiku移行）まで確定済み
- [マイページ基本設計書](./docs/マイページ基本設計書.md)：②担当作成。認証・公開プロフィール・登録情報・スレッド履歴・退会機能のマイページ機能を確定
- [コミュニティページ基本設計書](./docs/コミュニティページ基本設計書.md)：②担当作成。「発言小町」方式の自由スレッド掲示板、通報機能、管理者機能（将来拡張）を確定
- [開発ドキュメント（CONTRIBUTING）](./docs/CONTRIBUTING.md)：Git運用・ブランチ命名・コミット規約・GitHub Projects運用・Issueテンプレート・環境構築・コーディング規約・テストルール・Definition of Doneを規定

### テスト

- [テスト設計書](./docs/テスト設計書.md)
- ユニットテスト：フロント・バックエンドともJest
- E2E（API）：Jest + Supertest
- E2E（UI）：Playwright
- 手動確認：Swagger UI（`@nestjs/swagger`）
- 8月第2週前後を目安に、一度早期に全体結合して動作確認する方針

### 非機能設計

- [運用設計](./docs/運用設計.md)
- [性能設計](./docs/性能設計.md)
- [ログ設計](./docs/ログ設計.md)
- [可用性設計](./docs/可用性設計.md)
- [セキュリティ設計](./docs/セキュリティ設計.md)

## コントリビュート

Git運用・ブランチ命名・コミット規約・PRルール・Issueテンプレート・GitHub Projects運用・Definition of Doneの詳細は[開発ドキュメント（CONTRIBUTING）](./docs/CONTRIBUTING.md)を参照。要点のみ抜粋：

- ブランチは`feature/領域-内容`・`docs/ドキュメント名`・`fix/内容`の形式
- 直接mainにpushしない。必ずPR経由でマージ（`@aitutor-review review`でセルフレビュー後、セルフマージ可）
- Issue作成は必ずGitHub Projects（`Meguri-Musubi`）のボードから行う。担当者・ラベル・タイプ・優先度・開始日・目標完了日を設定
- 「実装完了＝テストも書いた状態」が完了の定義
- ④担当の実装タスクは GitHub Issue `#68`〜`#82`（マッピング機能・AIバックエンド・お知らせ）で管理

---


### その他の未確定事項

- **FR-007（コミュニティ機能）の無料/有料区分**：要件定義書2章では「本表とFR-007の間で未整理」と指摘済みだが、②のコミュニティページ基本設計書の権限設計（7章）を見ても無料/有料の区分は存在せず、ログイン済みなら誰でも同じ操作ができる設計になっている。プラン別の機能制限を実装するのか、それとも「有料（段階あり）」という記載自体を見直すのか要判断
- MVPとしてどの機能まで初期リリースに含めるか：フォロー・いいね・通知機能、山小屋情報、仲間募集・マッチング機能、管理者機能の詳細実装はMVP対象外・将来拡張として確定済み。上記以外のFR-001〜FR-007・FR-009〜FR-011・お気に入り・環境音再生はMVPスコープに含める前提で各設計書が進んでいる
- Instagram/Facebook Graph API（SNS連携）：初期リリースはスコープ外、将来拡張として保留
- 位置情報の公開範囲（表示側の粒度）：座標の取得方式・EXIF自動削除・候補地複数時のユーザー選択・同意取得は確定済み。他ユーザーへの公開粒度のみ未検討
- 通報以外のブロック機能の要否：通報機能はシンプルなユーザー通報→運営確認フローで確定済み
- コミュニティ投稿（`sacred_sites`新規追加）の重複チェックロジック：同じ聖地が複数回登録されないようにする方法が未定（③API設計書6章）
- AI連携インターフェース（④↔③間）の認証方式：サービス間トークン・APIキー等、方式未確定
- 持ち物リスト・お知らせ下書きをDBに永続化するか、都度AI生成してキャッシュのみにするか：DB永続化の方針で統一する案が出ているが最終確定は未（要件定義書11章・③API設計書6章参照）
- `mountains.jma_area_code`（気象庁地域コード）の各山への収集作業：着手が必要
- カテゴリの自動タグ付け：ユーザー投稿時のカテゴリを本人が選択するかAIが自動判定するかは④とのすり合わせが必要（③DB設計書3-6参照）
- 環境音（`ambient_sounds`）の素材準備：音源素材・シーン判定ロジックを誰がどう用意するか未定
- `subscriptions`（Stripe連携）の実装担当：①②③④のいずれに含めるか未定
- 開発スケジュール・マイルストーン：7/15以降 設計、7/19以降 実装前半、7/26以降 実装後半＋単体テスト、8/2以降 結合・テスト・調整（PRD10章参照）。8月第2週前後を目安に早期結合確認
