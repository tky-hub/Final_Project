# API設計書

### 1. ドキュメント情報

- **ドキュメント名**：めぐり結び API設計書
- **作成日**：2026年7月13日
- **作成者**：④担当
- **バージョン履歴**：

| バージョン | 日付 | 変更内容 |
| --- | --- | --- |
| v0.1 | 2026/07/13 | 初版作成（叩き台） |
| v0.2 | 2026/07/15 | 位置情報取得方式の変更（EXIF非依存・AIによる「都道府県＋聖地名称」の解析＋ジオコーディング）に伴い、マッピング機能に地名解決API（`location/resolve`）を追加。当時は災害・通行止め情報取得APIも検討対象に追加したが、2026/08/06の方針変更によりMVP対象外・将来拡張へ変更済み。4-4のグルメ関連エンドポイント（`/gourmet`）を廃止し、山小屋情報のみを扱う`/huts`エンドポイントに変更（要件定義書FR-008の見直しに伴う）。認証方式はBetter Auth想定からFirebase Authenticationになる可能性が高い旨に修正し、JWT前提だった記述を暫定表記に変更（4-1・5章共通仕様）。関連する外部API連携・注記を更新 |
| v0.3 | 2026/07/17 | ③（山・聖地情報担当）との確認事項すり合わせ結果を反映。4-2をデータの基本単位「聖地」中心に全面書き換え。装備品エンドポイントを運営マスタ＋AI整形方式に変更（ユーザー投稿用エンドポイントを削除）。4-4を「お知らせ（announcements）」に改称し運営手動投稿＋AI下書き支援方式に変更（4系統自動収集案を撤回、`/huts`を削除）。4-5からフォロー・通知エンドポイントを削除（MVPスコープ外確定）。認証方式をBetter Auth確定に修正（Firebase検討を撤回） |
| v0.4 | 2026/07/17 | エンドポイント名を`/api/sacred-places`に統一確定。`location/resolve`の2段階フロー・AI連携インターフェースの認証（共通APIキー方式）・お知らせ下書きの永続化方針を確定表記に修正。4-5にコミュニティ機能の確定スコープ（相談・募集は運営呼びかけのみ、通報は簡易フローのみ）と`/api/reports`エンドポイントを追加。管理者機能はAPI設計書には含めない旨を明記 |
| v0.5 | 2026/07/19 | 7/18(土)開発チームMTGを反映。**4-5を全面書き直し**：コミュニティ機能は②担当が「発言小町」方式の自由スレッド掲示板として詳細設計済みのため、④側の独自定義（`/api/posts/{post_id}/comments`・`/api/posts/{post_id}/likes`等）を撤回し、②の設計書への参照・概要のみに変更。4-3に投稿へのコメント機能廃止・コミュニティへの一本化を追記 |
| v0.6 | 2026/07/22 | **確定版**。④担当の追加セルフチェックにより、他ドキュメント（AI設計書v0.9・要件定義書v0.8）との整合を取った。①4-3の`POST /api/posts`ペイロード説明から、廃止済みの「コメント」を削除（同章内の廃止済み注記と矛盾していたため）。②6章「今後の検討事項」から、スコープ外に確定済みの「仲間募集・マッチング」機能に関する記述を削除。③4-2に、AI設計書7章で定義済みだった`GET /api/sacred-places/{site_id}/description`エンドポイントを追加（抜け漏れ）。あわせて11章相当の要件定義書との突き合わせで見つかった未解決の食い違い（`location/resolve`の2段階フローの確定状況、認証エンドポイントの命名統一）を6章に明記 |
| v0.7 | 2026/07/22 | **認証エンドポイントの命名をBetter Auth標準に統一することを確定**。4-1のエンドポイント表を`register`/`login`/`refresh`/`me`から`sign-up`/`sign-in`/`sign-out`/`session`に更新。6章の該当検討事項を解消済みとして整理 |
| v0.8 | 2026/07/22 | **一旦の完成版として提出**。6章に残っていた`location/resolve`の2段階フロー確定状況に関する記述（要件定義書とのステータス食い違い）は、対応を後回しにするため本書から削除。対応時期が来たら別途反映する |
| v0.9 | 2026/07/22 | **パス命名規則を統一確定**。認証・聖地情報・マッピング・お知らせ・会員プランなど、④担当の全エンドポイントが`/api/*`prefixで統一されている実態に合わせ、コミュニティ機能のエンドポイントも`/community/*`から**`/api/community/*`に統一する方針を確定**（②へのすり合わせ依頼事項として明記）。4-5の記載を更新し、6章にあった参照切れ（存在しない「6章参照」の指示）を解消 |
| v1.0 | 2026/08/05 | Stripeによる実決済を将来拡張へ変更。MVPでは無料プランの参照基盤のみを利用し、アップグレードAPI・Webhook・課金・解約処理は将来実装する方針を反映 |
| v1.1 | 2026/08/08 | 紹介文・装備品のAI生成／整形APIと環境音APIをMVP対象外・将来拡張へ変更。MVPは手動登録済み紹介文と構造化装備品一覧を返す |
| v1.2 | 2026/08/08 | 山・聖地専用管理画面用APIをMVPへ追加。Swagger等による直接データ修正を運営フローから削除 |
| v1.3 | 2026/08/08 | 一般お知らせをMVPではシード／起動時投入データの読み取り表示に限定。書き込み・AI下書き内部APIを将来拡張へ変更 |
| v1.4 | 2026/08/08 | AI推薦用の構造化属性・特徴タグの検索条件、レスポンス、管理API入力を追加 |
| v1.5 | 2026/08/13 | MVPの投稿画像保存をDocker Composeのローカルストレージへ変更し、お知らせをシード／起動時投入へ統一 |

> ※本ドキュメントは要件定義書（9章・12-1・12-5）を土台にした叩き台。エンドポイント名・パラメータ等はチームでの話し合いを経て確定させる。

---

### 2. 概要

本ドキュメントは、めぐり結びのバックエンドAPIについて、外部連携APIと自社API（内部API）の両方を整理する。特に④担当領域である「マッピング機能（マップ・投稿連携）」のAPIを中心に記載する。

なお、MVPの写真投稿先は、運営が座標と出典を確認した山・聖地マスタから選択する。候補がない場合は未登録場所申請を作成し、外部ジオコーディングやAIによる座標推定は行わない。

---

### 3. 外部API連携一覧

| 外部サービス | 用途 | 連携方式 | 備考 |
| --- | --- | --- | --- |
| Annict API | アニメ作品・話数情報の取得 | REST API（JSON） | 聖地情報と作品を紐付ける際に使用 |
| mountix API | 国内山岳の標高・位置情報の取得 | REST API（JSON） | 山の基本情報の正データとして利用 |
| 山・聖地マスタ | 確認済み座標と出典の保存、投稿候補検索 | REST API（JSON） | 地図表示はDBのWGS84座標をイラストマップへ投影する。外部ジオコーディングは利用しない |
| 気象庁API等（将来候補） | 将来の天気予報、災害・通行止め情報取得 | REST API（JSON） | MVPでは接続しない。将来実装時に仕様・利用条件・出典表記を再確認する |
| Instagram/Facebook Graph API | SNS連携（将来検討） | REST API（JSON） | 初期リリースはスコープ外 |

> 各APIの利用規約・レート制限は要件定義書9章・12-1を参照。

---

### 4. 内部API設計（自社バックエンド）

#### 4-1. 認証

> 認証方式は**Better Authで確定**（Firebase Authenticationへの変更検討は誤情報だったため撤回）。認証・「自分の情報取得」エンドポイントの命名は**Better Auth標準（`sign-up`/`sign-in`/`sign-out`/`session`）に統一することを確定（v0.7）**。

| メソッド | エンドポイント | 概要 |
| --- | --- | --- |
| POST | `/api/auth/sign-up` | 新規ユーザー登録 |
| POST | `/api/auth/sign-in` | ログイン（Better Authによるセッション/トークン発行） |
| POST | `/api/auth/sign-out` | ログアウト（セッション/トークンの無効化） |
| GET | `/api/auth/session` | ログイン中ユーザー情報・セッション状態の取得 |

> 旧`register`/`login`/`refresh`/`me`表記は廃止。トークンリフレッシュはBetter Auth標準の`session`エンドポイント経由のセッション管理に統合されるため、専用の`refresh`エンドポイントは設けない（②との実装すり合わせ時に、Better Auth側のセッション延長・自動リフレッシュの挙動を確認すること）。

#### 4-2. 聖地・山情報

**【確定】データの基本単位は「聖地（sites）」とする**。山を伴わない聖地（駅・商店街等）も扱えるようにするため。「山」情報は装備品・お知らせ等の内部グルーピングとAI推薦候補に使用し、聖地から`mountain_id`経由で参照する。天気キャッシュは将来拡張とする。
**エンドポイント名は`/api/sacred-places`に統一（確定）**。③（山・聖地情報担当）のAPI設計書と表記を揃えた。

**【更新・2026/08/08】** 説明文・装備品の公開GETは③のAPI設計書側を正とする。AI生成結果を登録するpush型内部APIは将来拡張とし、MVPでは呼び出さない。

| メソッド | エンドポイント | 概要 | 管轄 |
| --- | --- | --- | --- |
| GET | `/api/sacred-places` | 聖地一覧取得（検索・絞り込み対応：作品名、エリア、カテゴリ） | ③ |
| GET | `/api/sacred-places/{site_id}` | 聖地の詳細取得（標高、コースタイム、紹介文、装備品リストを含む。紐づく山があれば`mountain_id`経由で山情報も含む） | ③ |
| GET | `/api/sacred-places/{site_id}/description` | 手動登録済みの山・聖地説明文を取得。AI生成結果の登録は将来拡張 | ③ |
| GET | `/api/mountains/{mountain_id}/equipment` | 運営が整備した装備品マスターデータを取得。MVPではAI整形せず構造化一覧として使用 | ③ |
| GET | `/api/mountains/{mountain_id}/weather` | **将来拡張**：天気予報の取得。MVPでは提供しない | ③ |
| GET | `/api/mountains/{mountain_id}/alerts` | **将来拡張**：公式情報源から災害・通行止め情報を取得。MVPでは提供しない | ③ |
| **POST** | **`/api/internal/sacred-places/{site_id}/description`** | **将来拡張：④がAI生成した説明文を③へpush** | **④→③** |
| **POST** | **`/api/internal/sacred-places/{site_id}/packing-list`** | **将来拡張：④がAI整形した持ち物リストを③へpush** | **④→③** |

**【確定】装備品情報はユーザー投稿型を不採用**とする。MVPは運営マスターデータ（`mountain_equipment`）の構造化一覧を表示し、AI整形は将来拡張とする。旧`POST /api/mountains/{mountain_id}/equipment`（ユーザー投稿用）は廃止。

> **最新方針（2026-08-08）**：ユーザー投稿型を不採用とする判断は維持するが、AI整形は将来拡張へ変更する。MVPでは運営マスターデータを固定フォーマットの一覧として返す。紹介文も手動登録済みデータを返し、AI生成用内部POSTは提供しない。

#### 4-3. マッピング機能（投稿・地図連携）★④担当領域

| メソッド | エンドポイント | 概要 |
| --- | --- | --- |
| GET | `/api/place-candidates` | 都道府県・名称・読み・別名から公開済みの山・聖地マスタを検索する |
| POST | `/api/place-registration-requests` | 候補がない場所の登録申請を作成する |
| GET | `/api/place-registration-requests/mine` | 本人の申請状況を取得する |
| PATCH | `/api/admin/place-registration-requests/{id}` | 管理者が申請を承認済みマスタへ紐付ける、または理由付きで却下する |
| POST | `/api/posts` | 公開済みの`siteId`または`mountainId`のどちらか一方と写真URLを指定して投稿する。座標はクライアントから受け取らない |
| GET | `/api/posts` | 投稿一覧取得（聖地ID・エリア・ユーザーIDでの絞り込み対応） |
| GET | `/api/posts/{post_id}` | 投稿詳細の取得 |
| DELETE | `/api/posts/{post_id}` | 投稿の削除（投稿者本人のみ） |
| GET | `/api/map/pins` | 地図表示用のピン一覧取得（bounding box・聖地IDで絞り込み）。**レスポンス形式は①とのすり合わせにより確定（7/23）**：`lat`/`lng`は度（decimal degrees）表記の数値で返す（`35.6812`のような小数。度分秒形式・文字列不可）。座標系はWGS84（Googleジオコーディングの結果をそのまま利用） |

**レスポンス例（確定）**：
​```json
{
  "id": "string",
  "name": "string",
  "prefecture": "string",
  "lat": 35.6812,
  "lng": 139.7671,
  "thumbnailUrl": "string | null",
  "isSeed": true
}
​```
| POST | `/api/posts/{post_id}/image` | 画像アップロード（EXIF除去済みJPEGを`uploads/posts`へ保存し、Docker Composeの名前付きボリュームで永続化する） |

> 位置特定はEXIF・AI・外部ジオコーディングに依らず、投稿時に選択した公開済み山・聖地マスタからサーバー側で取得する。写真のEXIF情報（メタデータ）はアップロード時に自動削除する。画像リサイズ方針は要件定義書12-4を参照。
> **【Issue 28で確定】** 候補検索は`GET /api/place-candidates`、未登録場所の申請は`POST /api/place-registration-requests`を使用する。`POST /api/posts/location/resolve`は廃止する。
> **【7/18MTGで確定】本機能の投稿へのコメント機能は廃止**。感想・交流はすべてFR-007のコミュニティ（スレッド）に一本化する（4-5参照）。聖地情報詳細ページに「この聖地について話す」ボタンを設け、コミュニティトップページへ遷移する橋渡し導線を用意する（フロント側実装、①②とすり合わせ）。

#### 4-4. お知らせ（announcements）

> **【MVP】一般的な運営お知らせは、シードまたは起動時投入データを読み取り表示する。** MVP中の随時編集、管理画面からの投稿、AI下書き作成は行わない。天気予報や災害・通行止め等の公式情報連携も将来拡張であり、MVPのお知らせをリアルタイム防災情報として扱わない。

| メソッド | エンドポイント | 概要 |
| --- | --- | --- |
| GET | `/api/announcements` | お知らせ一覧取得 |
| POST | `/api/internal/announcements` | **将来拡張**：AI下書きまたは運営確認済みのお知らせを登録する。MVPでは提供しない |

> 山小屋情報（旧`/huts`エンドポイント）は要件定義書FR-008の見直しにより**MVP対象外として削除**した。

#### 4-5. コミュニティ機能（②担当領域・参照のみ）

> **【7/18MTGで方針転換・確定】** 当初④側で「相談・募集は運営呼びかけのみの掲示板形式」「`/api/posts/{post_id}/comments`・`/api/posts/{post_id}/likes`」として設計していたが、これは撤回する。コミュニティ機能は②担当のコミュニティページ基本設計書（`BasicDesign_CommunityPage.md`）で「発言小町」方式の自由なスレッド掲示板として詳細設計済みのため、本書では重複定義せず概要のみ記載する。
>
> - データ単位：`threads`（スレッド：親）／`comments`（コメント：子）。山・聖地単位の部屋分けはせず、コミュニティのトップページ1つに全スレッドが並ぶ。ユーザーは誰でも自由にスレッドを作成できる
> - 主なエンドポイント（②の設計書より。**v0.9でパス命名を`/api/community/*`に統一確定**：`GET/POST /api/community/threads`、`GET /api/community/threads/:id`、`PATCH/DELETE /api/community/threads/:id`（本人のみ）、`GET/POST /api/community/threads/:id/comments`、`PATCH/DELETE /api/community/comments/:id`（本人のみ）、`POST /api/community/reports`（通報。簡易フローのみ、AI自動判定等は対象外）
> - フォロー・いいね・通知機能・登山計画相談/メンバー募集/装備レビューの専用カテゴリは、いずれもMVPスコープ外・将来拡張として②側で確定済み（要件定義書FR-007参照）
> - 山・聖地運営管理と`role`判定はMVP。コミュニティ管理、ユーザー管理、管理者操作履歴は将来拡張
> - **【確定】パス命名規則**：認証（`/api/auth/*`）・聖地情報（`/api/sacred-places/*`）・マッピング（`/api/posts/*`）・お知らせ（`/api/announcements`）・会員プラン（`/api/plans/*`）と同様に、コミュニティ機能も`/api/*`prefixで統一する（旧`/community/*`表記から変更）。②側の実装への反映を依頼する

#### 4-7. 会員プラン

| メソッド | エンドポイント | 概要 |
| --- | --- | --- |
| GET | `/api/plans/me` | 自分の会員プラン情報取得。MVPでは契約レコードがない場合に無料プランを返す |
| POST | `/api/plans/upgrade` | **将来拡張**：Stripe導入後に有料プランへ切り替える。MVPでは利用しない |

> MVPではStripe API・Webhook・課金・解約処理と接続しない。将来すぐに有料区分を有効化できるよう、プラン参照APIと`subscriptions`を利用する基盤は維持する。

---

#### 4-9. 登山・聖地巡礼の記録

記録ページはログインユーザー本人の未削除`posts`を利用する。クライアントから任意のユーザーIDを受け取らず、認証セッションのユーザーIDを検索条件とする。

| メソッド | エンドポイント | 概要 |
|---|---|---|
| GET | `/api/mypage/memories?year=YYYY&month=MM&sort=desc&page=1&limit=20` | 本人の記録一覧。`posts`に`sacred_sites`と任意の`mountains`を結合し、未削除投稿のみ返す |
| GET | `/api/mypage/memories/summary` | 記録数、山・聖地・都道府県のユニーク件数、最終記録日を返す |
| DELETE | `/api/posts/{post_id}` | 本人の投稿を論理削除し、以後の記録一覧・サマリーから除外する |

MVPの日付条件と並び順には`posts.posted_at`を使い、レスポンスでは`recordedAt`として返す。実際の訪問日`visited_date`は将来拡張とする。

### 5. 共通仕様

- **通信形式**：JSON（`Content-Type: application/json`）
- **認証方式**：Better Auth標準のセッション/トークン方式に従う（Authorizationヘッダにトークンを付与）。具体的なヘッダ形式は②とのすり合わせ後に確定
- **日付形式**：ISO 8601（例：`2026-07-13T10:00:00Z`）
- **ページネーション**：`?page=1&limit=20`形式（一覧取得系エンドポイント共通）

#### エラーレスポンス形式（共通）

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "位置情報が不正です",
    "details": []
  }
}
```

#### ステータスコード方針

| コード | 用途 |
| --- | --- |
| 200 | 正常系（取得・更新成功） |
| 201 | 正常系（作成成功） |
| 400 | バリデーションエラー |
| 401 | 未認証 |
| 403 | 権限なし（例：他人の投稿削除） |
| 404 | リソースが存在しない |
| 500 | サーバーエラー |

> Swagger UI（`/docs`）は開発時のAPI仕様確認に使用できるが、MVPの運営データ修正手段には使用しない。

---

### 6. 今後の検討事項

- 将来拡張：会員プラン⇔Stripe連携、Webhook、アップグレード、解約、支払い失敗時の契約状態更新（要件定義書12-2参照）
- 将来、登録済み候補の検索補助へAIを使う場合も、座標は必ず確認済みマスタから取得し、AIによる推定値は採用しない
- 将来拡張のAI関連エンドポイント（説明文生成・レビューフロー等）は「AI設計書」を参照し、実装着手時に最新要件へ合わせて追加する

> ※旧「『仲間募集・マッチング』機能のエンドポイント詳細（②担当領域と連携して確定）」は削除した。仲間募集・マッチング機能（旧D案）は7/16 MTGで「作らない」方針が確定済みであり、実装しない機能のエンドポイント検討事項として残すべきではないため（要件定義書2章の同様の修正と対応）。
<!-- 2026-08-06 AI自然文山推薦検索 追補 -->

#### 4-8. AI自然文山推薦検索

既存の`GET /api/sacred-places?keyword=...`（通常キーワード検索）および`GET /api/place-candidates`（投稿候補検索）とは別APIとして定義する。

本機能は、4-2の「山はユーザーに見せない内部グルーピング」という従来方針の例外とする。推薦結果では行き先候補として山名を表示するが、地図ピン、投稿および最終的な詳細表示の基本単位は引き続き聖地とする。

| メソッド | エンドポイント | 概要 | 認証 |
| --- | --- | --- | --- |
| POST | `/api/mountains/recommend` | 自然文から希望条件を抽出し、登録済み山データを検索・推薦する | 不要。IP等によるレート制限を適用 |

リクエスト例：

```json
{
  "query": "東京都で日帰りできて、公共交通で行ける初心者向けで、秋に紅葉と展望を楽しめる山",
  "limit": 5
}
```

レスポンス例：

```json
{
  "interpretedConditions": {
    "area": "東京都",
    "difficulty": "beginner",
    "season": "autumn",
    "dayTrip": true,
    "publicTransport": "required",
    "features": ["autumn_leaves", "scenic_view"]
  },
  "recommendations": [
    {
      "mountainId": "string",
      "mountainName": "高尾山",
      "matchedConditions": ["初心者向け", "日帰り", "公共交通", "紅葉", "展望"],
      "facts": {
        "roundTripMinutes": 240,
        "dayTripSuitable": true,
        "publicTransportAccess": "good",
        "featureTags": ["autumn_leaves", "scenic_view"],
        "verifiedAt": "2026-08-08T00:00:00Z"
      },
      "reason": "登録済みの往復所要時間、日帰り可否、公共交通区分、紅葉・展望タグが希望条件に合います。",
      "sacredPlaces": [{ "id": "string", "name": "薬王院" }]
    }
  ],
  "disclaimer": "推薦は情報提供です。最新の天候・交通・登山道情報を確認してください。"
}
```

エラーは共通形式を用い、入力不足は`VALIDATION_ERROR`、AI解析失敗は`AI_SERVICE_UNAVAILABLE`、タイムアウトは`AI_TIMEOUT`、レート超過は`RATE_LIMITED`とする。候補0件は正常レスポンスとして空配列を返す。山の事実情報はDB取得値のみを使用し、LLMは条件抽出と推薦理由の整文に限定する。

「日帰り」「公共交通」「紅葉」「展望」は、それぞれ`mountain_search_attributes.day_trip_suitable`、`public_transport_access`、`mountain_tags.tag_code = autumn_leaves`、`mountain_tags.tag_code = scenic_view`で判定する。所要時間は`round_trip_minutes`を使用する。要求された属性が未登録の山を推測で補完せず、当該条件の候補から除外する。`publicTransport = required`の場合は`good`または`limited`を候補とし、区分もレスポンスに明示する。「日帰り」は代表コースの宿泊要否であり、出発地からの移動時間を含まない。本追補作成時点では未実装。

### 7. 天気・災害情報APIの将来拡張化（2026-08-06）

- `/api/mountains/{mountain_id}/weather`と`/api/mountains/{mountain_id}/alerts`はMVP対象外とする。
- MVPの`/api/announcements`は一般的な運営告知を返し、公式防災情報・リアルタイム情報であることを保証しない。
- 将来実装時は出典、取得時刻、キャッシュ時刻、有効期限、古い情報であることの表示、外部API障害時の扱いをレスポンス仕様に含める。
- 完全オフライン対応用のダウンロード・同期APIはMVPでは定義しない。Redis等のサーバーキャッシュはオフラインAPIではない。

### 8. 紹介文・装備品AI処理／環境音APIの将来拡張化（2026-08-08）

- 紹介文生成・レビュー・登録用の内部APIはMVPでは提供しない。公開APIは手動登録済みの`description`を返す。
- 装備品AI整形・生成結果登録用の内部APIはMVPでは提供しない。MVPは`equipmentName, requiredLevel`の構造化一覧を返す。
- `GET /api/sacred-places/{site_id}/ambient-sound`はMVP対象外とし、音源管理、シーン判定、再生仕様を決めた将来段階で実装する。

### 9. 山・聖地運営管理API（MVP・2026-08-08）

| Method | Endpoint | 用途 | 認証 |
| --- | --- | --- | --- |
| GET | `/api/admin/mountains` | 管理用山一覧・検索 | 管理者 |
| POST | `/api/admin/mountains` | 山の新規登録 | 管理者 |
| GET | `/api/admin/mountains/{id}` | 山の編集用データ取得 | 管理者 |
| PATCH | `/api/admin/mountains/{id}` | 山の編集 | 管理者 |
| GET | `/api/admin/sacred-places` | 管理用聖地一覧・検索 | 管理者 |
| POST | `/api/admin/sacred-places` | 聖地の新規登録 | 管理者 |
| GET | `/api/admin/sacred-places/{id}` | 聖地の編集用データ取得 | 管理者 |
| PATCH | `/api/admin/sacred-places/{id}` | 聖地の編集 | 管理者 |

全エンドポイントでBetter Authセッションと`user.role = admin`を検証する。MVPではDELETEを提供しない。公開取得API、ユーザーによる聖地追加API、管理更新APIは責務と権限を分離する。

`POST /api/admin/mountains`と`PATCH /api/admin/mountains/{id}`は、山本体に加えて必須の`searchAttributes`（`roundTripMinutes`、`dayTripSuitable`、`publicTransportAccess`、`publicTransportNotes`、`sourceUrl`、`verifiedAt`）と、0件以上の`featureTags`（`tagCode`、`sourceUrl`、`verifiedAt`）を受け取る。タグコードはMVPでは`autumn_leaves`と`scenic_view`のみ許可する。山本体・属性・タグは同一トランザクションで保存し、取得APIも同じ構造を返す。
