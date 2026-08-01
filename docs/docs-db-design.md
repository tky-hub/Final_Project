# DB設計書（めぐり結び）

**作成日**：2026-07-15／更新：2026-07-15（山・聖地の分離、Better Auth移行）／更新：2026-07-16（バッジ・投稿をsite_id基準に統一、環境音テーブル追加、審査フロー撤廃）／更新：2026-07-17（Annict/mountix連携カラム追加、天気API候補比較反映）／更新：2026-07-18（②とのすり合わせ反映：エンドポイント名・role統一・エラー形式・地域分担）／更新：2026-07-19（threads/comments新設・threads.mountain_id追加、subscriptions統合）／確認：2026-07-20（④要件定義書v0.7と照合。`posts.caption`は投稿者本人のキャプションとして維持済みであることを確認。修正不要）

作成目的：①②④担当とのすり合わせを経て確定した、チーム全体のDB設計書。1ヶ月という開発期間を踏まえ、MVPスコープを絞り込んだ最終版。

---

## 1. 概要

めぐり結びのMVPは、以下の20テーブル（Better Auth管理の`user`・`session`・`account`・`verification`の4テーブルを含む）で構成する。当初検討していた`routes`（AIルート生成）・`follows`（フォロー）・`notifications`（通知）・`payments`（決済履歴）・`post_photos`・`badge_conditions`・`ai_generation_logs`は、PRDの必須機能に含まれない、または1ヶ月の開発期間に見合わないと判断し、MVPスコープから外した（9節に理由をまとめる）。**`announcements`（お知らせ）は簡素化した形で採用している。**

---

## 2. テーブル一覧

| テーブル名 | 種別 | 概要 |
|---|---|---|
| `user`・`session`・`account`・`verification` | Better Auth管理（`user`のみ拡張可） | 認証・ユーザー基本情報（Better Auth連携。詳細は3-1参照） |
| `user_profiles` | マスタ寄り（②担当） | 公開プロフィール情報（`nickname`・`avatar_url`・`bio`。3-1-1参照） |
| `subscriptions` | マスタ寄り | Stripeサブスクの契約状態 |
| `mountains` | マスタ | 山の物理情報（**ユーザーには見せない内部的なグルーピング単位**。3-3参照） |
| `sacred_sites` | マスタ（ユーザー投稿による拡張あり） | 物語を持つ個別の聖地スポット（ユーザーが直接触れる基本単位） |
| `equipment` | マスタ | 装備品の種類 |
| `categories` | マスタ | カテゴリ（**固定リストではなく運用しながら増減できるデータ**。3-6参照） |
| `mountain_equipment` | 中間テーブル | 山ごとの推奨装備とそのレベル |
| `announcements` | マスタ寄り（運営が随時更新） | 簡単なお知らせ・現在の主要情報の掲示 |
| `posts` | トランザクション | ユーザーの思い出投稿（聖地単位。ソフトデリート対応） |
| `ambient_sounds` | マスタ（新規） | 聖地情報詳細ページで再生する環境音 |
| `threads` | トランザクション（マスタ寄り） | コミュニティのスレッド（発言小町方式・部屋分けなし） |
| `comments` | トランザクション | スレッドへのコメント（②担当。旧・投稿へのコメントから置き換え） |
| `reports` | トランザクション（②担当） | スレッド・コメントへの通報（FR-007の通報機能） |
| `badges` | マスタ | バッジの種類（**聖地単位＝1聖地1バッジ**。3-11参照） |
| `user_badges` | トランザクション（中間テーブル） | ユーザーごとのバッジ獲得記録 |
| `favorite_mountains` | トランザクション | ユーザーがお気に入り登録した山 |

---

## 3. テーブル定義（カラム定義表）

### 3-1. `user`（Better Auth管理・拡張フィールドあり）

**設計方針の変更**：認証をFirebase Authenticationから**Better Auth**に変更したことに伴い、テーブル構造が変わる。Better Authは外部サービスではなく、**認証データを自分たちのDBに直接持つ**ライブラリのため、以下のテーブルをBetter Auth側が自動生成・管理する。

| テーブル名 | 管理 | 概要 |
|---|---|---|
| `user` | Better Auth（拡張可） | 基本情報（id・email・name等）。**②との照合により、`bio`・`image`（アバター）は`user_profiles`側に分離して持たせる方式に統一した。管理者機能は将来拡張のため、`role`は現時点では持たせない** |
| `session` | Better Auth自動生成 | ログインセッション情報 |
| `account` | Better Auth自動生成 | 認証情報（**パスワードは`user`ではなく`account`に保存される**。OAuth連携時の情報もここ） |
| `verification` | Better Auth自動生成 | メール確認等のトークン管理 |
| `user_profiles` | ②担当 | 公開プロフィール情報（`nickname`・`avatar_url`・`bio`）。認証の核（`user`）とは分離して管理する |

`user`テーブルの主なフィールド（Better Auth標準）：

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | TEXT | NOT NULL | PK | Better Auth標準の主キー |
| name | TEXT | NOT NULL | | Better Auth標準（表示名として利用） |
| email | TEXT | NOT NULL | UNIQUE | Better Auth標準 |
| emailVerified | BOOLEAN | NOT NULL | | Better Auth標準 |
| status | VARCHAR | NOT NULL | | **【新規・②の退会機能に伴い追加】**アカウント状態（`active`／`withdrawn`）。デフォルトは`active`。退会時は`withdrawn`に更新する論理削除方式とし、レコード自体は削除しない |
| createdAt / updatedAt | TIMESTAMP | NOT NULL | | Better Auth標準 |

**【②との照合結果・確定】**：`bio`（自己紹介）・`image`（アバター画像）は、`user`テーブルには持たせず、**`user_profiles`テーブル側で管理する**方式に統一した。`role`（管理者判定）も、管理者機能自体が将来拡張のため、現時点では`user`に持たせない。将来、管理者機能を実装する段階で改めて追加を検討する。

**【退会機能に伴う運用ルール・確定】**：退会時は`user.status`を`withdrawn`に更新するのみとし、`user`レコード自体・`posts`・`user_badges`・`favorite_mountains`・`threads`・`comments`は**削除しない**。表示時（投稿一覧・バッジ図鑑・コミュニティのスレッド等）は、`status`が`withdrawn`のユーザーの投稿者名を「退会済みユーザー」に差し替えて表示する。これにより、退会者が出ても聖地詳細ページの「みんなの投稿」やコミュニティの賑わいが欠けることを防ぐ。

### 3-1-1. `user_profiles`（公開プロフィール：新設）

**【②との照合により新規追加】** 認証の核となる`user`テーブルとは分離し、他ユーザーにも公開されるプロフィール情報を管理する。

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID | NOT NULL | PK | プロフィールID |
| user_id | UUID | NOT NULL | FK → user.id | 対象ユーザー |
| nickname | VARCHAR | NOT NULL | | 公開されるユーザー名 |
| avatar_url | TEXT | NULL可 | | プロフィール画像URL |
| bio | TEXT | NULL可 | | 自己紹介文 |
| created_at / updated_at | TIMESTAMP | NOT NULL | | 共通カラム |

**補足**：`session`・`account`・`verification`はBetter AuthのCLIがスキーマを自動生成するため、本ドキュメントでは詳細なカラム定義を割愛する（実装時は`@better-auth/cli generate`で生成されるスキーマに従う）。ER図上もこの3テーブルは「Better Auth管理」として簡略表記する。

### 3-2. `subscriptions`

**【確定】②担当との統合版**：③（`stripe_subscription_id`・`plan`等）と②（`payment_customer_id`・`payment_method_summary`）、それぞれにあった有用なカラムを統合した。プラン名のカラムは`plan`に統一する（②案の`plan_name`は不採用）。

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| user_id | TEXT | NOT NULL | FK → user.id | 対象ユーザー |
| stripe_subscription_id | VARCHAR | NOT NULL | | Stripe側のサブスクリプションID |
| payment_customer_id | VARCHAR | NOT NULL | | Stripe側の顧客ID（②案を採用） |
| payment_method_summary | VARCHAR | NULL可 | | 決済方法の表示用情報（例：「Visa下4桁1234」等。②案を採用） |
| plan | VARCHAR | NOT NULL | | プラン種別（free／premium） |
| status | VARCHAR | NOT NULL | | 契約状態（active／canceled／past_due等） |
| current_period_end | TIMESTAMP | NULL可 | | 現在の契約期間の終了日 |
| created_at / updated_at | TIMESTAMP | NOT NULL | | 共通カラム |

**補足**：決済の取引履歴（何にいくら払ったか等）はStripe側の管理画面を正とし、自分たちのDBでは「現在の契約状態」のみを持つ。詳細な取引ログが必要になった場合は、別途`payments`テーブルを追加する。クレジットカード番号等の機微情報はStripe側のみで保持し、本テーブルには一切保存しない。

### 3-3. `mountains`（山マスタ）

**【確定】ユーザーには見せない、内部的なグルーピング単位**：UI設計書（Home・モーダル・聖地情報詳細ページ）は、地図のピン・検索・表示すべて「聖地（`sacred_sites`）」単位で設計されており、「山」という単位はユーザー向け画面には登場しない。`mountains`は、**装備品（`mountain_equipment`）・天気キャッシュ・お知らせ（`announcements`）を、複数の聖地にまたがって共有・管理するための内部的なグルーピング**として位置づける。

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| name | VARCHAR | NOT NULL | | 山の名称（例：白山） |
| name_kana | VARCHAR | NOT NULL | | 読み仮名 |
| prefecture | VARCHAR | NOT NULL | | 所在地（都道府県） |
| elevation | INTEGER | NOT NULL | | 標高 |
| difficulty | VARCHAR | NULL可 | | 難易度（初級／中級／上級等） |
| recommended_season | VARCHAR | NULL可 | | 推奨シーズン |
| latitude | DECIMAL | NOT NULL | | 代表地点（登山口等）の緯度 |
| longitude | DECIMAL | NOT NULL | | 代表地点（登山口等）の経度 |
| jma_area_code | VARCHAR | NULL可 | | **【候補・要確認】気象庁の天気予報API利用時に使う地域コード**。緯度経度から自動変換はできないため、山ごとに事前調査して登録する想定（気象庁データを天気予報API候補とする場合のみ必要） |
| equipment_summary | TEXT | NULL可 | | 【確定・2026-07-23追加】AIが`mountain_equipment`を参照して整形した「持ち物リスト」文章。同じ山であれば装備は基本共通という判断から山単位で保持（④担当と合意） |
| created_at / updated_at | TIMESTAMP | NOT NULL | | 共通カラム |

**補足**：天気・混雑状況はDBに保存せず、Redisのキー（`weather:{mountain_id}`等）でその場限りのキャッシュとして扱う。地図表示は**Google Maps Platform**を利用し、本テーブルの`latitude`/`longitude`をそのまま渡す。**データソース（現時点の情報。要確認）**：`name`・`elevation`・`latitude`/`longitude`等の初期シードデータは、**mountix API**（国内山岳の標高・位置情報API）を正データとして取り込むことを想定している。

### 3-4. `sacred_sites`（聖地：物語を持つ個別スポット）

**`category_id`はこのテーブルに持たせる**：アニメ・映画の聖地は山を伴わないケース（駅・商店街・学校等）が多いため、山を伴わない聖地もカテゴリ検索できるよう、`mountains`ではなく`sacred_sites`側に持たせる。

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| mountain_id | UUID / BIGINT | NULL可 | FK → mountains.id | 紐づく山（山を伴わない聖地はNULL） |
| name | VARCHAR | NOT NULL | | 聖地の名称（例：白山比咩神社奥宮） |
| category_id | UUID / BIGINT | NOT NULL | FK → categories.id | カテゴリ |
| description | TEXT | NULL可 | | 由来・説明文（AIが生成する紹介文もここに格納） |
| annict_work_id | VARCHAR | NULL可 | | 【現時点の情報・要確認】Annict APIの作品IDを保持し、アニメ・映画カテゴリの聖地と作品情報を紐付ける想定 |
| prefecture | VARCHAR | NOT NULL | | ユーザーが入力する都道府県（座標マッピングの入力元） |
| latitude | DECIMAL | NOT NULL | | 緯度（**Exif等の写真メタデータからは取得しない**。ユーザーが入力した都道府県＋聖地名称をもとに座標を付与する。**現時点の情報・要確認**：Google Maps Platformの逆ジオコーディングを使うか、AIが直接推定するかは担当者の設計時に確定） |
| longitude | DECIMAL | NOT NULL | | 経度（同上） |
| thumbnail_url | VARCHAR | NULL可 | | 【2026-07-26追加・#58実装時判明】一覧・モーダル表示用の代表写真URL。運営がSeedデータ投入時に用意する（投稿写真とは別） |
| created_by | TEXT | NULL可 | FK → user.id | 運営登録はNULL、ユーザー投稿追加の場合はそのユーザー（Better Authの`user.id`はTEXT型） |
| created_at / updated_at | TIMESTAMP | NOT NULL | | 共通カラム |

**【確定】審査フローはMVPでは設けない**：ユーザー投稿は即時公開とし、`status`（公開／審査中）カラムは持たない。運営の確認・承認コストを避け、シンプルな設計にする。悪意ある投稿・重複投稿への対応が将来必要になった場合は、`status`カラムと審査フローを改めて追加することを展望として残す。

### 3-5. `equipment`（装備品マスタ）

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| name | VARCHAR | NOT NULL | | 装備品名（登山靴、雨具、熊鈴等） |
| icon | VARCHAR | NULL可 | | アイコン識別子 or 画像パス |

### 3-6. `categories`（カテゴリマスタ）

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| name | VARCHAR | NOT NULL | | カテゴリ名（初期値の例：アニメ・映画／歴史・合戦場／霊山・信仰。**固定リストではなく、運用しながら増減できるデータ**として扱う） |
| sort_order | INTEGER | NOT NULL | | 表示順 |

**カテゴリの見せ方（検討中）**：カテゴリの分類名・数を設計書側で固定表記するのではなく、本テーブル（マスタデータ）の内容をそのままフィルタボタンとして動的に生成する案も検討中。この場合、分類名や数を変更したい場合はデータの追加・編集のみで対応でき、UI側の実装変更が不要になるというメリットがある。

**【確定・2026-07-23】** カテゴリは投稿時に**ユーザーが選択**する方式で確定（AI自動判定は現行スコープに含めない）。`sacred_sites.category_id`は引き続きNOT NULLのまま維持する（④担当と合意）。将来AI自動判定を追加検討する場合は改めてnullable化を相談する。

### 3-7. `mountain_equipment`（中間テーブル：山ごとの推奨装備）

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| mountain_id | UUID / BIGINT | NOT NULL | FK → mountains.id | 対象の山 |
| equipment_id | UUID / BIGINT | NOT NULL | FK → equipment.id | 対象の装備品 |
| required_level | VARCHAR | NOT NULL | | 必須／推奨／あると安心 |

**補足**：単純な多対多ではなく`required_level`を持たせることで、「初心者向けに何が必須か」を山ごとに表現できる設計にしている。**シードデータ作成時のトーンについて（チーム合意事項）**：MVPで扱う山はライトな登山初心者・アニメファンを主軸とするため、「登山靴必須」等の本格的な装備ではなく、「動きやすい靴（サンダル・ヒール不可）」「雨具（レインコート）」程度の軽いトーンで登録する。本格的な装備（登山靴・アイゼン等）は、将来的に上級者向けの山を追加する際に、その山用のデータとして登録する。

**「あったほうが良い持ち物」表示との連携方式**：聖地情報詳細ページの「あったほうが良い持ち物」は、AIが完全に自由生成するのではなく、**本テーブル（`mountain_equipment`）のデータをAIが参照し、文章として整形して表示する折衷案**。これにより、同じ山であれば表示内容の一貫性が保たれる。

### 3-8. `announcements`（お知らせ）

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| title | VARCHAR | NOT NULL | | お知らせタイトル（例：〇年〇月〇日 成田山 火災） |
| content | TEXT | NULL可 | | 詳細内容（AIが公式情報＋関連情報を整理・要約して生成する想定） |
| mountain_id | UUID / BIGINT | NULL可 | FK → mountains.id | 対象の山（特定の山に紐づかない全体的なお知らせの場合はNULL） |
| published_at | TIMESTAMP | NOT NULL | | 公開日時 |
| created_at / updated_at | TIMESTAMP | NOT NULL | | 共通カラム |

**補足**：チームから「現在の主要な情報を簡単に載せたい」という要望を受け、緊急度（`severity`）等の分類は持たせず、タイトル・本文・対象の山（任意）・公開日時のみのシンプルな構成にしている。投稿は当面、運営（管理者権限を持つユーザー）のみが行う想定。**AIの活用範囲（チーム合意事項）**：お知らせの`content`は、AIが公式情報＋関連情報を整理して生成する想定（情報源・粒度は別途整理する）。

### 3-9. `posts`（投稿・思い出マッピング）

**`site_id`を必須・`mountain_id`は持たない**：③（山は内部グルーピングでユーザーには見せない）の確定、およびUI設計書の投稿API（都道府県＋聖地名称のみを受け取る）と整合させるため、投稿は「聖地（`sacred_sites`）」に対して行うものとし、`mountain_id`は持たせない（必要な場合は`sacred_sites.mountain_id`を経由して参照する）。

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| user_id | TEXT | NOT NULL | FK → user.id | 投稿したユーザー（Better Authの`user.id`はTEXT型） |
| site_id | UUID / BIGINT | NOT NULL | FK → sacred_sites.id | 投稿対象の聖地 |
| photo_url | VARCHAR | NULL可 | | 写真（1投稿1枚） |
| caption | TEXT | NULL可 | | 投稿コメント・感想 |
| posted_at | TIMESTAMP | NOT NULL | | 投稿日時 |
| deleted_at | TIMESTAMP | NULL可 | | 論理削除用（ソフトデリート）。削除時にNULLでなくなる。`user_badges`（バッジ獲得記録）は投稿の削除と連動して消えない設計のため、その聖地への投稿が0件になっても獲得済みバッジは保持される。**同一聖地の投稿が0件になった場合（最後の1件を削除した場合）**、投稿一覧・詳細には「この投稿は削除されました」と表示する |
| created_at / updated_at | TIMESTAMP | NOT NULL | | 共通カラム |

**補足**：投稿編集で聖地名・都道府県を変更した場合、座標の再マッピングが必要になる（実装は④担当）。**プライバシー対応（チーム合意事項）**：`photo_url`に格納する写真は、アップロード時にExif等の撮影メタデータ（位置情報・撮影日時・機種情報等）を自動削除した上で保存する。投稿の位置情報自体は写真から取得せず、対象の`sacred_sites`側の座標（AIマッピング済み）を参照する。

### 3-9-1. `ambient_sounds`（環境音：新規）

**【新規テーブル】**：聖地情報詳細ページで、写真クリック時に再生する環境音（森・鳥の声、夜間の虫の声、焚き火の音等）に対応するため新設する。

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| site_id | UUID / BIGINT | NOT NULL | FK → sacred_sites.id | 対象の聖地 |
| sound_url | VARCHAR | NOT NULL | | 音源ファイルのURL |
| scene_type | VARCHAR | NOT NULL | | シーン種別（森／夜／焚き火 等） |
| created_at / updated_at | TIMESTAMP | NOT NULL | | 共通カラム |

**【確定・2026-07-23】** シーン判定ロジックは④担当、音源素材の収集は①担当が用意する役割分担で確定。環境音機能自体もMVPスコープに含める前提で確定（④担当と合意）。

### 3-10. `threads`（コミュニティ・スレッド：親）

**【確定・新設】コミュニティは山・聖地単位の部屋分けをしない**：「発言小町」のような、**1つのトップページにスレッドが並ぶ**シンプルな形式とする。運営が初期にシードとしていくつかスレッドを立てておき、賑わっているように見せる。ユーザーは自由にスレッドを立てられる。

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| user_id | TEXT | NOT NULL | FK → user.id | スレッドを立てたユーザー（作成者） |
| mountain_id | UUID / BIGINT | **NULL可** | FK → mountains.id | **【確定・②】関連する山（任意）**。山に関するスレッドは選択、山と関係ない雑談・自己紹介等のスレッドはNULL。指定する場合は`mountains.id`に存在する値のみ設定可。自由入力用の`mountain_name`カラムは設けない |
| title | VARCHAR | NOT NULL | | スレッドタイトル |
| description | TEXT | NULL可 | | スレッドの説明文（任意） |
| comment_count | INTEGER | NOT NULL | | コメント数（表示高速化のための非正規化カウンタ。デフォルト0、コメント投稿時にインクリメント） |
| status | VARCHAR(20) / ENUM | NOT NULL | | **【②追加】スレッドの状態**（`open`／`closed`／`deleted`）。デフォルトは`open` |
| last_commented_at | TIMESTAMP | NOT NULL | | **【②追加】最新コメント日時**。スレッド一覧を「最新コメント順」でソートする際に使用。コメント投稿時に更新する |
| created_at / updated_at | TIMESTAMP | NOT NULL | | 共通カラム |

### 3-11. `comments`（コミュニティ・コメント：子）

**【確定・置き換え】旧`comments`（`post_id`ベース、投稿への個別コメント）から置き換え**：投稿（`posts`）への個別コメント機能は不採用となったため、既存の`comments`テーブルを、コミュニティのスレッドに対するコメント（子）として再利用する。

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| thread_id | UUID / BIGINT | NOT NULL | FK → threads.id | 対象のスレッド（旧`post_id`から変更） |
| user_id | TEXT | NOT NULL | FK → user.id | コメントしたユーザー |
| content | TEXT | NOT NULL | | コメント内容 |
| created_at / updated_at | TIMESTAMP | NOT NULL | | 共通カラム |

**未確定事項**：橋渡しCTA（「この聖地について話す」ボタン）から、新規スレッド作成画面に遷移する際、聖地名をスレッドタイトルの初期値として自動入力するかどうかは②の実装判断とする。

**【②からの追加事項】**：`comments`テーブルはそのまま使用（変更なし）。`threads`テーブルに`status`・`last_commented_at`の2カラムを追加。なお、`status`による論理削除（`deleted`）は、`posts.deleted_at`（タイムスタンプ方式）とは異なる方式（ステータス方式）だが、テーブルの持ち主が異なる（`posts`は③、`threads`は②）ため、統一は必須としない。

### 3-11-1. `reports`（通報：②担当・新規追加）

**【確定・追記漏れの修正】** ②のコミュニティページ基本設計書にあるFR-007の通報機能に対応するテーブル。以前のすり合わせで反映漏れとなっていたため、今回追加する。

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| reporter_user_id | TEXT | NOT NULL | FK → user.id | 通報したユーザー |
| target_type | VARCHAR | NOT NULL | | 通報対象の種別（`thread`／`comment`） |
| target_id | UUID / BIGINT | NOT NULL | | 通報対象のID（ポリモーフィック関連。`target_type`によって`threads.id`または`comments.id`を指す） |
| reason_code | VARCHAR | NOT NULL | | 通報理由（迷惑行為／誹謗中傷／危険情報／個人情報／営利・勧誘／著作権／その他） |
| detail | TEXT | NULL可 | | 通報の詳細（任意、1000文字以内） |
| status | VARCHAR | NOT NULL | | 対応状態（未対応／調査中／対応済み／却下等。将来の管理者機能実装時に使用） |
| created_at | TIMESTAMP | NOT NULL | | 通報日時 |

**補足**：`target_id`は複数種類の対象（スレッド・コメント）を参照するポリモーフィック関連。DBレベルの外部キーを厳密に保ちたい場合は、スレッド通報・コメント通報など対象別のテーブルへ分割する案もある（②のコミュニティページ基本設計書にも同様の注記あり）。同一ユーザーによる同一対象への未対応の重複通報は1件に制限する（アプリケーション側のロジックで担保）。

### 3-12. `badges`（バッジマスタ）

**`mountain_id`から`site_id`に変更**：「聖地1つにつきバッジは1つ」という仕様のため、バッジの単位を山から聖地に変更する。

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| name | VARCHAR | NOT NULL | | バッジ名（例：対応する聖地名を表示） |
| icon_url | VARCHAR | NOT NULL | | バッジ画像 |
| site_id | UUID / BIGINT | NOT NULL | FK → sacred_sites.id | 対応する聖地（1聖地＝1バッジ） |
| description | TEXT | NULL可 | | バッジの説明文 |
| created_at / updated_at | TIMESTAMP | NOT NULL | | 共通カラム |

### 3-13. `user_badges`（獲得記録・中間テーブル）

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| user_id | TEXT | NOT NULL | FK → user.id | 獲得したユーザー |
| badge_id | UUID / BIGINT | NOT NULL | FK → badges.id | 獲得したバッジ |
| achieved_at | TIMESTAMP | NOT NULL | | 達成日時 |

### 3-14. `favorite_mountains`（お気に入りの山）

| カラム名 | 型 | NULL | PK/FK | 説明 |
|---|---|---|---|---|
| id | UUID / BIGINT | NOT NULL | PK | 主キー |
| user_id | TEXT | NOT NULL | FK → user.id | お気に入り登録したユーザー |
| mountain_id | UUID / BIGINT | NOT NULL | FK → mountains.id | お気に入り登録した山 |
| created_at | TIMESTAMP | NOT NULL | | 共通カラム |

**補足**：当初は山・聖地・投稿すべてに対応するポリモーフィック設計（`favorites`）を検討したが、実装の複雑さと1ヶ月という開発期間を踏まえ、**「山」だけをお気に入り登録できるシンプルな設計に絞った**。聖地・投稿のお気に入りが必要になった場合は、将来的に別テーブルとして追加を検討する。

**【確定】お気に入りカードのタップ時の遷移先ロジック（①との合意事項）**：お気に入り一覧で山のカードをタップした際、その山に紐づく`sacred_sites`の件数によって遷移先を自動的に切り替える。
- 聖地が1件のみ：その聖地の詳細ページへ直接遷移
- 聖地が2件以上：その山に紐づく聖地の一覧画面を挟み、ユーザーに選ばせる

テーブル設計（`favorite_mountains`）自体の変更は不要で、フロント側の遷移ロジックのみで対応する。

---

## 4. リレーション概要

```
mountains (1) ── (多) sacred_sites
mountains (多) ── (多) equipment       … 中間テーブル mountain_equipment（required_level付き）
mountains (1) ── (多) announcements（任意。全体向けお知らせの場合はNULL）
categories (1) ── (多) sacred_sites
sacred_sites (1) ── (多) posts
sacred_sites (1) ── (多) badges       … 1聖地＝1バッジ
sacred_sites (1) ── (多) ambient_sounds
user (1) ── (多) posts
user (1) ── (多) comments
threads (1) ── (多) comments
user (1) ── (多) threads
user (1) ── (多) reports（通報。target_idはthreads/commentsへのポリモーフィック関連）
mountains (1) ── (多) threads（任意。山と関係ないスレッドはNULL）
user (1) ── (多) user_badges
badges (1) ── (多) user_badges
user (1) ── (多) subscriptions
user (1) ── (多) favorite_mountains
mountains (1) ── (多) favorite_mountains
user (1) ── (多) sacred_sites（created_by。ユーザー投稿による拡張）
```

---

## 5. 命名規則

- テーブル名：複数形・スネークケース（例：`sacred_sites`）
- 中間テーブル：関連する2テーブル名を組み合わせる（例：`mountain_equipment`）
- 主キー：`id`
- 外部キー：`対象テーブル単数形_id`（例：`mountain_id`、`category_id`）
- 共通カラム：`created_at`、`updated_at`を全テーブルに付与
- **`user_id`の型について**：Better Authの`user.id`はTEXT型で発行されるため、他テーブルの`user_id`（外部キー）もTEXT型に合わせる（本書で便宜上`UUID / BIGINT`と記載している箇所も、`user_id`に関してはTEXT型に読み替える）

---

## 6. キャッシュ方針（Redis）

- 天気・混雑状況はDBに保存せず、Redisのキー（`weather:{mountain_id}`、`mountain_status:{mountain_id}`等、TTL：例1時間）でその場限りのキャッシュとして扱う
- 山単位でキーを持つことで、同じ山にある複数の聖地から天気情報を重複取得しない

**オフライン対応について（フロントエンド側の実装課題）**：山中で電波が完全に届かない（圏外・機内モード）状況では、Redis側のキャッシュ期限をいくら延ばしても対応できない。これはサーバー側の設計ではなく、**フロントエンド（スマホアプリ側）でのローカルキャッシュ**で対応すべき課題である。

- 案A（採用）：登山口など電波のある場所にいる間に、天気・混雑状況を24〜48時間程度の期限付きでスマホのローカル（Local Storage・SQLite等）に保存しておく。完全な圏外でも確認できるため、安全面での目的に合致する
- 案B（不採用）：Redisのキャッシュ期限を1〜2日に延ばす方式。サーバー側だけで完結できるが、完全な圏外では機能しない（電波が一瞬繋がった瞬間にしか効果がない）ため、根本的な解決にならない
- `announcements`（お知らせ）も天気と同様、山中での閲覧が想定されるため、同じくフロントエンド側のローカルキャッシュ対応が望ましい

---

## 7. 地図表示について

- `maps`のような専用テーブルは持たない
- `mountains.latitude` / `longitude`（および`sacred_sites.latitude` / `longitude`）を、そのままGoogle Maps・Leaflet等の地図ライブラリに渡して表示する

---

## 8. 未確定・要チーム確認事項

- **1投稿1枚の前提**：複数枚の写真投稿を許可する場合は、`posts`の設計変更（別テーブル化）が必要
- **`announcements`のホーム画面での表示件数・優先度**：何件表示するか、緊急性の高い順に並べるか等はUI側と合わせて要確認
- **座標マッピングのロジック**：都道府県＋聖地名称→座標、という変換を「AIが直接推定する」か「Google Maps Platformの逆ジオコーディングAPIで確定する」か（あるいはAIが入力整形を担い、確定はGoogle Maps側で行うか）、実装方式は担当者の設計時に確定する
- **`annict_work_id`の使い方**：Annict APIから取得した作品情報を、どこまで`sacred_sites`に反映するか（話数情報等も持たせるか）は要検討
- **AIが生成する説明文・お知らせの情報源・粒度**：`sacred_sites.description`や`announcements.content`をAIがどこまでの情報源から、どの程度の粒度で生成するかは別途整理が必要
- ~~カテゴリの自動タグ付け~~ → 2026-07-23確定（3-4節参照）
- ~~`ambient_sounds`の素材準備~~ → 2026-07-23確定（3-9-1節参照）

**確定事項**：
- **バッジは「聖地」単位**（1聖地＝1バッジ）に変更。以前の「1山制覇＝1バッジ」から修正。`badges.mountain_id`は`site_id`に変更（3-11参照）。`badge_conditions`のような条件マスタは不要（9節参照）。
- 「あったほうが良い持ち物」表示は、`mountain_equipment`のデータをAIが参照・整形する折衷案を採用（3-7参照）。
- `mountains`は**ユーザーには見せない内部的なグルーピング単位**（装備品・天気キャッシュ・お知らせの管理単位）と位置づける。`posts`・`badges`はユーザーが直接触れる「聖地（`sacred_sites`）」単位に統一し、`mountain_id`は持たせない（3-3・3-9・3-11参照）。
- `posts`に論理削除用の`deleted_at`を追加（ソフトデリート。3-9参照）。
- 環境音再生機能に対応する`ambient_sounds`テーブルを新設（3-9-1参照）。
- `categories`は固定リストとして設計書に明記せず、マスタデータをそのままフィルタとして動的に生成する（3-6参照）。
- `announcements`（お知らせ）の投稿は**運営（管理者）限定**とする。火災・通行止め等の安全に関わる情報のため、誰でも投稿できる形にすると誤情報・悪意ある投稿のリスクがある。現地の状況報告は`posts`でのユーザー投稿に任せ、`announcements`は公式な注意喚起として役割を分ける。
- 認証はFirebase AuthenticationからBetter Authに変更。`users`は`user`（Better Auth管理・拡張可）に置き換え、`session`・`account`・`verification`が新たに加わる（3-1参照）。
- 投稿の位置情報はExif（写真のメタデータ）から取得せず、ユーザー入力（都道府県＋聖地名称）をもとに座標をマッピングする（AI／Google Maps Platformのどちらで確定するかは本節参照）。写真のメタデータはアップロード時に自動削除する（3-4・3-9参照）。
- 技術スタックは、フロントエンド：Next.js、バックエンド：NestJS、認証：Better Auth、決済：Stripeで確定（ただし認証・決済まわりは今後変更の可能性あり）。

---

## 9. MVPスコープから外したテーブルとその理由

| テーブル | 理由 |
|---|---|
| `routes`（AIルート生成） | めぐり結びの正式な4機能に「AIルート自動生成」は含まれていないため（構想段階の要素が混在していた） |
| `follows`（フォロー） | PRDは「コミュニティ機能」とのみ記載でフォロー必須ではない。フォロー実装は認証・権限・フォロー一覧・フォロワー一覧・解除・通知まで波及し、1ヶ月の開発期間に見合わないため |
| `notifications`（通知） | フォロー機能を外したことで必要性が下がったため、あわせてMVP対象外とする |
| `payments`（決済履歴） | Stripe側の管理画面を正とし、アプリ側では`subscriptions`（契約状態）のみを持てば足りるため |
| `post_photos` | 1投稿1枚の前提のため、`posts.photo_url`で足りる |
| `badge_conditions` | 【確定】バッジ獲得条件は「1山制覇＝1バッジ」のシンプルな条件で進めることが確定したため、複雑な条件マスタは不要 |
| `ai_generation_logs` | デバッグ・コスト管理用の付加機能のため、MVPでは不要 |

---

## 10. ER図

```mermaid
erDiagram
    MOUNTAINS ||--o{ SACRED_SITES : contains
    MOUNTAINS ||--o{ MOUNTAIN_EQUIPMENT : has
    MOUNTAINS ||--o{ ANNOUNCEMENTS : "may relate to"
    EQUIPMENT ||--o{ MOUNTAIN_EQUIPMENT : "used in"
    CATEGORIES ||--o{ SACRED_SITES : classifies
    SACRED_SITES ||--o{ POSTS : "location of"
    SACRED_SITES ||--o{ BADGES : "1 site = 1 badge"
    SACRED_SITES ||--o{ AMBIENT_SOUNDS : has
    USER ||--o{ SACRED_SITES : "adds (optional)"

    USER ||--o{ SUBSCRIPTIONS : has
    USER ||--o{ POSTS : creates
    USER ||--o{ COMMENTS : writes
    USER ||--o{ USER_BADGES : earns
    USER ||--o{ FAVORITE_MOUNTAINS : saves
    USER ||--o{ SESSION : "has (Better Auth管理)"
    USER ||--o{ ACCOUNT : "has (Better Auth管理)"
    USER ||--|| USER_PROFILES : has
    MOUNTAINS ||--o{ FAVORITE_MOUNTAINS : "saved as"

    USER ||--o{ THREADS : creates
    THREADS ||--o{ COMMENTS : has
    USER ||--o{ COMMENTS : writes
    BADGES ||--o{ USER_BADGES : "granted as"
    USER ||--o{ REPORTS : submits

    USER {
        text id PK
        text email
        text name
        varchar status
    }
    USER_PROFILES {
        uuid id PK
        uuid user_id FK
        varchar nickname
        text avatar_url
        text bio
    }
    SESSION {
        text id PK
        text user_id FK
    }
    ACCOUNT {
        text id PK
        text user_id FK
    }
    SUBSCRIPTIONS {
        uuid id PK
        text user_id FK
        varchar plan
        varchar status
    }
    MOUNTAINS {
        uuid id PK
        varchar name
        int elevation
        varchar difficulty
        varchar jma_area_code
    }
    SACRED_SITES {
        uuid id PK
        uuid mountain_id FK
        varchar name
        uuid category_id FK
        varchar annict_work_id
        text created_by FK
    }
    EQUIPMENT {
        uuid id PK
        varchar name
    }
    CATEGORIES {
        uuid id PK
        varchar name
    }
    MOUNTAIN_EQUIPMENT {
        uuid id PK
        uuid mountain_id FK
        uuid equipment_id FK
        varchar required_level
    }
    ANNOUNCEMENTS {
        uuid id PK
        varchar title
        uuid mountain_id FK
    }
    POSTS {
        uuid id PK
        text user_id FK
        uuid site_id FK
        varchar photo_url
        timestamp deleted_at
    }
    AMBIENT_SOUNDS {
        uuid id PK
        uuid site_id FK
        varchar sound_url
        varchar scene_type
    }
    THREADS {
        uuid id PK
        text user_id FK
        uuid mountain_id FK
        varchar title
        int comment_count
        varchar status
        timestamp last_commented_at
    }
    COMMENTS {
        uuid id PK
        uuid thread_id FK
        text user_id FK
    }
    REPORTS {
        uuid id PK
        text reporter_user_id FK
        varchar target_type
        uuid target_id
        varchar reason_code
        varchar status
    }
    BADGES {
        uuid id PK
        uuid site_id FK
        varchar name
    }
    USER_BADGES {
        uuid id PK
        text user_id FK
        uuid badge_id FK
        timestamp achieved_at
    }
    FAVORITE_MOUNTAINS {
        uuid id PK
        text user_id FK
        uuid mountain_id FK
    }
```

**凡例**：`||--o{`は「1対多」の関係を表す（左側が1、右側が多）。

---

## 11. 役割分担（確定）

DB設計（データの持ち方）とは別に、「誰が実装するか」という役割分担。

- **リーダー・フロント担当**：Home・モーダル・詳細ページ（UIの枠組み）・マイページのバッジ図鑑（フロント）＋バッジ図鑑のバックエンド＋**お気に入り（`favorite_mountains`）機能の実装**
- **コミュニティ機能・ユーザー認証担当**：フルスタック（マイページのプロフィール編集含む）。`user`（Better Auth）・`threads`・`comments`（発言小町方式のコミュニティ機能。部屋分けなし、スレッド一覧のトップページ形式）の実装
- **山・聖地情報担当（自分）**：フルスタック（本DB設計、天気APIとのキャッシュ連携、Seedデータの中部・関西エリア収集含む）
- **マッピング担当**：マップ・投稿連携（フロント）＋AI連携部分のバックエンド（`posts`・座標マッピング・お知らせ生成等のAIロジック）

**Seedデータの地域分担（②とのすり合わせで確定）**：②＝関東より北、③＝中部・関西、①＝九州。詳細はAPI設計書0-3参照。

**`subscriptions`（Stripe連携）の実装担当は、上記4担当のいずれに含めるか引き続き未定。**

**②とのすり合わせで確定した共通事項**：
- エンドポイント名は`/api/sacred-places`に統一
- アカウント種別は、将来管理者機能を実装する際に`role`という名前で統一する（`account_type`は不採用）。**ただし管理者機能自体が将来拡張のため、`user`テーブルには現時点で`role`カラムを持たせない**（3-1参照）
- エラーレスポンス形式は`{ "error": { "code", "message", "details" } }`（④案）に統一
- 管理者画面（ユーザー管理・聖地情報編集とも）はMVPでは実装せず、拡張機能として後回しにする

**開発プロセスの合意事項**：8月第2週前後を目安に、一度早めに全体を組み合わせて動作確認する方針とする（進行状況により柔軟に対応）。


---

## 参照ドキュメント

- PRD：[docs-prd.md](docs-prd.md)
- DB設計書：[docs-db-design.md](docs-db-design.md)
- API設計書（山・聖地情報担当）：[docs-api-design-mountains.md](docs-api-design-mountains.md)
- 開発ドキュメント（CONTRIBUTING）：[docs-contributing.md](docs-contributing.md)
