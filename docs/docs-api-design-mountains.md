# API設計書：山・聖地情報担当

**サービス名**：めぐり結び
**担当範囲**：山・聖地情報（`mountains`／`sacred_sites`）のDB・API、コミュニティ投稿によるデータ追加のCRUD。紹介文・持ち物リストのAI生成結果受け取り、天気・災害情報API、環境音APIは将来拡張
**作成日**：2026-07-15／更新：2026-07-15（画面・ボタン起点のAPI対応表、Seedデータ運用方針を追加）／更新：2026-07-16（天気API連携ロジック・候補比較を追加）／更新：2026-07-17（④とのすり合わせ結果を反映）／更新：2026-07-18（②とのすり合わせ結果を反映：エンドポイント名統一・エラー形式・地域分担）／確認：2026-07-20（④要件定義書v0.7と照合）／更新：2026-08-08（山・聖地の専用運営管理画面をMVPへ追加し、Swagger等による直接データ修正運用を廃止）／更新：2026-08-13（一般お知らせをシード／起動時投入の読み取り専用へ変更）／更新：2026-08-08（AI推薦用の構造化属性・特徴タグをMVPへ追加）

---

## 0. 前提整理

### 0-1. 本設計書の役割分担上の位置づけ
- **UI（見た目・レイアウト）**：①リーダー・フロント担当
- **本設計書の担当範囲**：上記UIが呼び出す**API・DB・フェッチロジック**（山・聖地情報に関する部分）
- **AIロジック自体の実装**：④マッピング担当。本設計書は「AIの生成結果をどう受け取り、どこに格納するか」までを担当し、AIの中身（プロンプト設計等）は対象外

### 0-2. 前提とする設計判断（DB設計書と整合）
- `mountains`：基本は内部グルーピングだが、AI推薦結果では山名を候補として表示する。MVPでは装備品・一般的な運営お知らせ・AI推薦用構造化属性／タグの単位として使用する。天気キャッシュおよび危険情報との連携は将来拡張
- `sacred_sites`：ユーザーが直接触れる基本単位。`category_id`・`annict_work_id`を持つ
- `posts`：`site_id`基準（`mountain_id`は持たない）
- カテゴリは固定リストではなく、`categories`マスタから動的にフィルタ生成（検討中）

### 0-3. Seedデータの役割分担・運用方針

**【②とのすり合わせにより更新】** 当初はリサーチ・収集を③が一手に担う想定だったが、地域ごとに分担することで確定した。

| 作業 | 担当 |
|---|---|
| 選定基準の提案 | ④（既存の聖地巡礼マップサービスで紹介済みの場所に絞る／mountix APIにデータがある山に限定する／初期10〜20件程度でMVPを作る、という基準を提案済み） |
| 対象となる山・聖地の候補リサーチ（地域分担） | ②：関東より北／③：中部・関西／①：九州 |
| 対象カテゴリの初期方針 | アニメ・ドラマ・映画の有名どころを優先してピックアップ（歴史・霊山カテゴリは今後拡充） |
| Seedデータの件数目安 | **【確定】15〜20件程度**（標高等も考慮しつつ、所要時間の面で「手軽に行けそう」と感じられる場所を優先して選定する） |
| 各山・聖地の詳細データ収集（標高・由来・装備品等） | 各担当がリサーチ時に合わせて収集（mountix API／Annict API／人手調査を組み合わせる） |
| AI推薦用属性・タグの収集 | 代表コース所要時間、日帰り可否、公共交通区分、紅葉・展望タグを根拠URL・確認日時とともに収集する |
| 収集データをDBに投入するseedスクリプトの実装・実行 | ③（`npm run seed`。開発ドキュメント②環境構築参照） |
| 一般お知らせのMVPデータ | 確認済みの内容をシードまたはDocker Compose起動時に投入し、アプリからは読み取り専用とする |
| コミュニティ発の「話題の場所」の追加 | ②の掲示板機能を通じて、ユーザーから話題の聖地が挙がった場合はリストに追加検討 |

**流れ（概要）**：①各担当が自分の地域（②:関東以北／③:中部・関西／①:九州）でアニメ・ドラマ・映画の有名どころをリサーチ→②各データ項目をAPI（mountix/Annict/Google Maps）と人の調査で収集→③収集データを登録用データ（CSV/JSON等）に集約→④seedスクリプトでDBに一括投入→⑤アプリ起動後、`GET /api/sacred-places`等で取得され画面に反映される。

---

## 1. データフロー全体像

```
【投稿時】
ユーザー入力（都道府県＋聖地名称＋写真）
  → ④AIサービスへ座標マッピング依頼（担当外）
  → 座標確定
  → sacred_sites に該当データがなければ新規作成（審査なし・即時公開）
  → posts に投稿レコード作成（site_id 紐付け）
  → Home地図にピンとして反映

【閲覧時：Home】
Home画面表示
  → GET /api/sacred-places（一覧・ピン用）
  → GET /api/announcements（お知らせ欄）
  → GET /api/categories（カテゴリフィルタ用）

【閲覧時：モーダル／詳細ページ】
ピンクリック
  → GET /api/sacred-places/:id（モーダル用サマリー）
  → 「詳しくは→」
  → GET /api/sacred-places/:id/detail（詳細ページ用）
       ├─ 将来：sacred_sites.mountain_id を辿り、天気情報を取得（MVPでは実行しない）
       ├─ mountain_equipment の装備名・必須度を構造化一覧で返す（AI整形は将来拡張）
       └─ sacred_sites.description（運営が登録した紹介文）を返す（AI生成は将来拡張）
  → GET /api/sacred-places/:id/posts（投稿一覧）
  → 将来：GET /api/sacred-places/:id/ambient-sound（環境音。MVPでは呼び出さない）
```

---

## 2. 画面・ボタン起点のAPI対応表

「どのボタンを押すと、どのAPIが呼ばれるか」を画面単位で一覧化したもの。実装時はこの表を見れば、画面側から必要なAPIをすぐ特定できる。

### Home画面

| トリガー（操作） | 呼び出すAPI |
|---|---|
| 画面表示時 | `GET /api/sacred-places`、`GET /api/announcements`、`GET /api/categories` |
| カテゴリボタン押下 | `GET /api/sacred-places?category=xxx` |
| 検索窓に入力・検索実行 | `GET /api/sacred-places?keyword=xxx` |
| 地図上のピンをクリック | `GET /api/sacred-places/:id`（モーダル表示） |

### マッピングした聖地情報（モーダル）

| トリガー（操作） | 呼び出すAPI |
|---|---|
| モーダル表示時 | `GET /api/sacred-places/:id`（Homeのピンクリックと同一） |
| 「詳しくは→」ボタン | `GET /api/sacred-places/:id/detail` へ遷移 |

### 聖地情報詳細ページ

| トリガー（操作） | 呼び出すAPI |
|---|---|
| ページ表示時 | `GET /api/sacred-places/:id/detail`（MVPでは持ち物リスト・紹介文等を取得。天気は将来拡張） |
| 投稿一覧の表示（会員のみ全件。ゲストは401/403＋案内表示） | `GET /api/sacred-places/:id/posts` |
| 将来：写真クリック（環境音再生） | `GET /api/sacred-places/:id/ambient-sound`。MVPでは呼び出さない |
| 「自分も投稿する」ボタン | ④の座標マッピングAPIを経由後、`POST /api/sacred-places`（未登録の聖地の場合）→`posts`作成（④担当のAPI設計書側で定義） |

### コミュニティ投稿・聖地情報の追加（ユーザー投稿導線）

| トリガー（操作） | 呼び出すAPI |
|---|---|
| 新規聖地情報の投稿確定 | `POST /api/sacred-places` |
| 運営による聖地情報の修正 | `PATCH /api/admin/sacred-places/:id` |

### 内部連携（画面操作ではなく、他システムからのトリガー）

| トリガー | 呼び出すAPI |
|---|---|
| 将来：④のAIが紹介文を生成完了 | `POST /api/internal/sacred-places/:id/description`。MVPでは提供しない |
| 将来：④のAIが持ち物リストを整形完了 | `POST /api/internal/sacred-places/:id/packing-list`。MVPでは提供しない |
| 将来：④のAIがお知らせ下書きを作成完了 | `POST /api/internal/announcements`。MVPでは提供しない |
| （将来拡張）詳細ページ表示時の天気取得 | `GET /api/mountains/:id/weather`。MVPでは呼び出さない |
| MVP：持ち物一覧表示時 | `GET /api/mountains/:id/equipment`から構造化データを取得。AI整形は将来拡張 |

---

## 3. エンドポイント一覧

### 3-1. 山・聖地情報の取得系

| # | Method | Endpoint | 用途 | 認証 | 主なレスポンス項目 |
|---|---|---|---|---|---|
| 1 | GET | `/api/sacred-places` | 地図表示・一覧用のピン取得。【確定・2026-07-26】`isSeed: true`のデータを配列の先頭に優先表示する（ゲスト・会員で件数制限の違いはなし） | 不要（ゲスト可） | `id, name, prefecture, lat, lng, thumbnailUrl, categoryId, isSeed` の配列 |
| 2 | GET | `/api/sacred-places?category=xxx&keyword=xxx` | カテゴリ・キーワード絞り込み | 不要 | 同上（フィルタ済み） |
| 3 | GET | `/api/sacred-places/:id` | モーダル用サマリー取得 | 不要 | `id, name, prefecture, photoUrl, description, latestPost{id, publishedAt}, isSeed` |
| 4 | GET | `/api/sacred-places/:id/detail` | 詳細ページ用の情報取得 | 不要 | MVP：`id, name, description, packingList, category, annictWorkId`。`weather`は将来拡張 |
| 5 | GET | `/api/categories` | カテゴリ一覧（フィルタボタン用） | 不要 | `id, name, sortOrder` の配列 |
| 6 | GET | `/api/announcements` | お知らせ一覧取得 | 不要 | `id, title, content, mountainId, publishedAt` の配列 |
| 7 | GET | `/api/sacred-places/:id/ambient-sound` | **将来拡張**：環境音取得。MVPでは提供しない | 不要 | `soundUrl, sceneType` |
| 8 | GET | `/api/sacred-places/:id/posts?page=1` | 「みんなの投稿」投稿一覧取得（ページング） | **会員のみ全件。ゲストは401/403相当を返す** | `posts[]{id, userId, nickname, photoUrl, caption, publishedAt}, hasNext`。ゲストには「シードまたは最新投稿のみ表示・続きは要ログイン」とフロント側で案内する |

### 3-2. コミュニティ投稿によるデータ追加（CRUD）

**【確定】審査フローは設けない**：ユーザー投稿は即時公開とする（DB設計書8節参照）。

| # | Method | Endpoint | 用途 | 認証 | 備考 |
|---|---|---|---|---|---|
| 1 | POST | `/api/sacred-places` | ユーザーによる新規聖地情報の追加・即時公開 | 必須 | 【確定・2026-07-23】座標が一定距離（目安50m）以内に既存レコードがあれば候補提示しユーザーに選ばせる簡易判定（アプリ側ロジック）。表記ゆれのAI判定は将来拡張（④担当と合意） |
| 2 | POST | `/api/admin/sacred-places` | 運営による聖地情報の新規登録 | 必須（`role=admin`のみ） | 専用管理画面から登録し、入力検証と確認画面を経て保存する |
| 3 | PATCH | `/api/admin/sacred-places/:id` | 運営による聖地情報の編集 | 必須（`role=admin`のみ） | 専用管理画面から名称・カテゴリ・紹介文・位置情報等を修正する |

### 3-3. 山・装備品まわり

| # | Method | Endpoint | 用途 | 認証 | 主なレスポンス項目 |
|---|---|---|---|---|---|
| 1 | GET | `/api/mountains/:id/equipment` | 山ごとの推奨装備を取得。MVPでは画面表示用の構造化一覧として使用 | 不要 | `equipmentName, requiredLevel` の配列 |

### 3-4. 天気キャッシュ連携（将来拡張・MVP対象外）

| # | Method | Endpoint | 用途 | 認証 | 備考 |
|---|---|---|---|---|---|
| 1 | GET | `/api/mountains/:id/weather` | **将来拡張**：山の天気情報取得 | 不要 | MVPでは提供しない。キャッシュ方式・TTLは実装時に再決定 |

#### 3-4-1. 過去検討した内部ロジック（将来設計の参考）

```
将来 GET /api/mountains/:id/weather が呼ばれる
  ↓
① Redisに weather:{mountain_id} というキーがあるか確認
  ↓
【ある場合（キャッシュヒット）】
  → そのままRedisの値を返す（外部APIは呼ばない）
  ↓
【ない場合（キャッシュミス。初回アクセス or TTL切れ）】
  → 外部天気API（要選定）を呼び出す
  → 取得した天気データを weather:{mountain_id} として Redis に保存（TTLは要再設計）
  → その値をレスポンスとして返す
```

**参考上のポイント**：将来キャッシュを採用する場合、`mountain_id`単位にすることで同じ山に紐づく複数聖地からの重複取得を避けられる。ただし情報鮮度を優先し、TTLは実装時に再設計する。

#### 3-4-2. 外部天気APIが失敗した場合のフォールバック（要検討）

- 外部APIがエラー・タイムアウトした場合、**古いキャッシュが残っていればそれを返す**（多少古くても「情報なし」よりは有用という判断）か、「天気情報を取得できませんでした」という明示的なエラーを返すか、方針を決める必要がある
- 天気API自体の選定（気象庁API等）はPRD・DB設計書で「要選定」のまま。選定が決まり次第、この節に反映する

#### 3-4-3. バッチ事前取得（将来検討）

- MVPでは天気情報自体を取得しない。将来実装時に、オンデマンド取得とバッチ事前取得を情報鮮度・API利用条件・コストの観点から再比較する
- 将来的にアクセス数が増え、外部APIのレート制限が問題になった場合は、人気の山だけバッチ化する等の改善を検討する

#### 3-4-4. 完全オフライン対応との関係（将来拡張）

- Redisキャッシュはサーバー側の負荷軽減であり、完全な圏外では利用できない。端末への事前保存、オフライン地図、圏外閲覧、再接続時同期を含む完全オフライン対応はMVP対象外とし、将来まとめて設計する

#### 3-4-5. 天気APIの過去候補（将来実装時に再評価）

過去検討では気象庁データ系を候補としていたが、天気・災害情報連携を将来拡張へ変更したため採用確定を解除する。実装着手時点の公式仕様、利用条件、安定性を確認して再選定する。

| 候補 | コスト | 粒度 | 形式 | 注意点 |
|---|---|---|---|---|
| 気象庁公式サイトのJSON（過去の第一候補） | 無料 | 都道府県・地域単位 | JSON | 政府標準利用規約準拠で利用可能だが、正式な公開APIではなく無保証・仕様変更のリスクあり |
| 天気予報API（livedoor互換・非公式ラッパー） | 無料 | 気象庁と同等 | JSON（扱いやすく整形済み） | 個人開発者が運営しているため、サービス継続性のリスクあり。気象庁公式JSONの代替候補として保持 |

**過去の評価**：気象庁データに揃えることで地域コード管理やパース処理を共有できる利点があると評価していた。現在は採用未確定であり、`mountains.jma_area_code`の事前収集もMVPでは行わない。

### 3-5. AI連携インターフェース（④との受け渡し）

| # | Method | Endpoint | 用途 | 呼び出し元 | 備考 |
|---|---|---|---|---|---|
| 1 | POST | `/api/internal/sacred-places/:id/description` | **将来拡張**：④のAIサービスが生成した紹介文を`sacred_sites.description`に格納 | ④のバックエンド | MVPでは提供しない |
| 2 | POST | `/api/internal/mountains/:mountain_id/packing-list` | **将来拡張**：AI整形した持ち物リストを`mountains.equipment_summary`へ格納 | ④のバックエンド | MVPでは提供しない |
| 3 | POST | `/api/internal/announcements` | **将来拡張**：④のAIサービスが整理したお知らせ内容を登録 | ④のバックエンド | MVPでは提供しない。将来実装時に確認・公開フローを設計する |

---

## 4. ④担当とのすり合わせ結果（確定事項）

| 論点 | 確定内容 | 本設計書への影響 |
|---|---|---|
| 山/聖地どちらが主役か | **聖地（`sacred_sites`）を主役とする**。④のエンドポイントも`site_id`基準に変更 | 本設計書の方針（0-2）と一致。ただし④は`/api/sites`、本設計書は`/api/sacred-places`と名称が異なるため統一が必要（5節参照） |
| 認証方式 | **Better Authで確定** | 本設計書の方針と一致。追加変更なし |
| フォロー・いいね・通知 | **MVP対象外で確定** | 本設計書はもともと該当機能を含まないため影響なし |
| 装備品情報 | 運営が管理する`mountain_equipment`を使用し、ユーザー投稿型は不採用。MVPは構造化一覧、AI整形は将来拡張 | 本設計書の方針（3-3・3-5・10章）と一致 |
| お知らせ（announcements/alerts） | MVPはシード／起動時投入データの読み取り表示。随時編集・AI下書きは将来拡張 | MVPでは`GET /api/announcements`のみを利用する。`POST /api/internal/announcements`と確認・公開フローは将来設計する |
| 山小屋情報（huts） | **MVP対象外で確定** | 本設計書は対象外のため影響なし |

---

## 5. ②担当とのすり合わせ結果（確定事項）

| 論点 | 確定内容 | 本設計書への影響 |
|---|---|---|
| エンドポイント名の統一（①③④間の論点。②は当事者ではないが、この場で報告・確認された） | **`/api/sacred-places`に統一** | 本設計書の既存の命名がそのまま採用された。④側の`/api/sites`、①側の`/api/sacred-sites`を`/api/sacred-places`に変更してもらう形になる |
| 決済情報の持ち場所 | **③の`subscriptions`に一本化**。②の`users.payment_customer_id`等は不要に | 変更なし（もともと③側は`subscriptions`のみで設計済み） |
| アカウント種別の呼び方 | **`role`に統一**（②の`account_type`は`role`に合わせる） | 変更なし（もともと③側は`user.role`で設計済み） |
| エラーレスポンスの形式 | **④の形式`{ "error": { "code", "message", "details" } }`を全体で採用** | 本設計書にはこれまで共通エラー形式の定義が無かったため、新たに明記する（5-1参照） |
| Better Authのエンドポイント名 | **`sign-up`/`sign-in`/`sign-out`/`session`に統一**（②の`/auth/login`等を変更） | 変更なし（もともと③側はこの命名で設計済み） |
| 管理者画面 | **山・聖地の運営管理画面はMVPで実装する**。ユーザー・コミュニティ・通報等の管理画面は将来拡張とする | 山・聖地の登録・編集は専用画面と`/api/admin/*`を正式な運用経路とする。Swagger UIは開発時の仕様確認・API試験に限り、本番データ修正には使用しない |
| モーダル・詳細ページの役割分担 | **UI（枠組み）は①、フェッチ・データ連携は③** | 本設計書の位置づけ（0-1）と一致。追加変更なし |
| お気に入り機能の実装 | **①が実装**（`favorite_mountains`のフロント/バックエンドとも） | DB設計・テーブル定義は③が担当のまま、実装（コードを書く）担当が①という役割分担 |

### 5-1. 共通エラーレスポンス形式（確定）

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "位置情報が不正です",
    "details": []
  }
}
```

④の形式を全担当共通のエラーレスポンスとして採用する。本設計書の全エンドポイントも、エラー時はこの形式で返す。

---

## 6. 未確定・要すり合わせ事項

- [x] ~~コミュニティ投稿の重複チェックロジック~~ → 2026-07-23確定（上記3-1節参照）
- [x] ~~AI連携インターフェースの認証方式~~ → 2026-07-23確定（上記3-5節参照）
- [x] ~~持ち物リストの永続化方針~~ → 2026-07-23確定（上記3-5節参照）
- [ ] `announcements`のAI下書きの情報源：ニュース記事から自動収集するのは著作権・信頼性の観点でリスクがあるとの指摘あり。公式情報（気象庁・自治体等）に限定するか、運営入力文をAIが整形するだけに留めるか、方針を確定する必要がある
- [x] ~~`location/resolve`の投稿フローへの組み込み~~ → 2026-07-23確定：候補プレビューはDB非保存、投稿確定時（`POST /api/posts`）のみ永続化するステートレス構成で確定（④担当と合意）
- [ ] エンドポイント名・パス・レスポンス形式は、①④担当との実装時のすり合わせで微修正の可能性あり（ただし聖地関連は`/api/sacred-places`で統一することは①③④の間で決定済み。5節参照）
- [ ] 将来拡張：天気・災害情報APIの再選定、`jma_area_code`要否、出典・取得時刻・情報鮮度の表示
- [ ] 将来拡張：外部API障害時と完全オフライン時のフォールバック方針


---

## 参照ドキュメント

- PRD：[docs-prd.md](docs-prd.md)
- DB設計書：[docs-db-design.md](docs-db-design.md)
- API設計書（山・聖地情報担当）：[docs-api-design-mountains.md](docs-api-design-mountains.md)
- 開発ドキュメント（CONTRIBUTING）：[docs-contributing.md](docs-contributing.md)
<!-- 2026-08-06 AI自然文山推薦検索 追補 -->

## 7. AI自然文山推薦検索との連携

### 7-1. Home画面からの呼び出し

| トリガー | 呼び出すAPI |
| --- | --- |
| 通常検索を実行 | `GET /api/sacred-places?keyword=xxx` |
| 「AIにおすすめを聞く」を実行 | `POST /api/mountains/recommend` |

### 7-2. 山データ検索の責務

AI担当は自然文を構造化条件へ変換し、山・聖地情報担当は検証済み条件を用いて`mountains`、`mountain_search_attributes`、`mountain_tags`と`sacred_sites`を検索する。LLMが山レコードを生成したり、DBに存在しない標高・難易度・季節・アクセス・特徴情報を補完したりしてはならない。

基本検索対象は`mountains.name`、`prefecture`、`elevation`、`difficulty`、`recommended_season`とする。MVPでは追加で次の構造化条件を使用する。

| 利用者の条件 | DB判定 |
| --- | --- |
| 所要時間 | `mountain_search_attributes.round_trip_minutes` |
| 日帰り | `mountain_search_attributes.day_trip_suitable = true` |
| 公共交通 | `mountain_search_attributes.public_transport_access IN ('good', 'limited')`。結果に実際の区分を含める |
| 紅葉 | `mountain_tags.tag_code = 'autumn_leaves'` |
| 展望 | `mountain_tags.tag_code = 'scenic_view'` |

必須条件の属性レコードまたはタグがない山は候補から除外し、説明文やLLM知識から補完しない。属性・タグの定義と根拠情報はDB設計書3-3-1、3-3-2、12章を正とする。「日帰り」は代表コースの宿泊要否、「公共交通」は通常時の登山口アクセス区分であり、特定出発地からの所要時間やリアルタイム運行状況は判定しない。

### 7-3. 結果と遷移

結果には山ID、山名、適合条件、推薦理由、関連聖地一覧を含める。関連聖地が1件なら詳細へ直接遷移し、複数件ならHome上で聖地候補を選択させる。候補0件は条件を自動で緩和せず空配列を返す。本追補作成時点では未実装。

## 8. 天気・災害情報／完全オフライン対応のスコープ変更（2026-08-06）

天気予報API、災害・通行止め情報API、Redis天気キャッシュ、端末ローカル保存、オフライン地図、圏外閲覧および再接続時同期はMVP対象外とする。一般的な`announcements`はMVPに残すが、公式防災情報とは区別する。将来実装時は3-4の過去案をそのまま採用せず、最新のAPI仕様と安全要件に基づき再設計する。

## 9. 登山・聖地巡礼の記録ページとの連携

- 記録ページは新しい永続化単位を作らず、本人の未削除`posts`を利用する。
- `posts.site_id`から`sacred_sites`を取得し、`sacred_sites.mountain_id`がある場合のみ`mountains`を結合する。
- 取得APIは`GET /api/mypage/memories`、集計APIは`GET /api/mypage/memories/summary`とし、認証セッションのユーザーIDで本人のデータに限定する。
- 聖地詳細への遷移には`sacred_sites.id`を使用する。山に紐づかない聖地も正常に返す。
- MVPでは`posted_at`を記録日として扱い、実訪問日、地図、カレンダー、完全オフライン対応は将来拡張とする。

## 10. 紹介文・装備品AI処理／環境音のスコープ変更（2026-08-08）

- MVPの紹介文は運営が登録した`sacred_sites.description`を返し、AI生成完了をAPIレスポンスの前提にしない。
- MVPの持ち物は`mountain_equipment`と`equipment`を結合した構造化一覧を返し、AI整形済み文章や`equipment_summary`を必須にしない。
- 紹介文・持ち物のAI内部連携APIと環境音APIは将来拡張とする。既存の設計案は将来実装時の参考として保持する。

## 11. 山・聖地運営管理API（MVP、2026-08-08）

山・聖地マスタの運用更新は、専用管理画面から次の管理APIを呼び出す。Swagger UIは開発時の仕様確認・API試験にのみ使用し、本番データの登録・修正手段にはしない。

| Method | Endpoint | 内容 |
|---|---|---|
| GET | `/api/admin/mountains` | 山一覧の取得・検索 |
| POST | `/api/admin/mountains` | 山の新規登録 |
| GET | `/api/admin/mountains/:id` | 山の編集対象取得 |
| PATCH | `/api/admin/mountains/:id` | 山情報の更新 |
| GET | `/api/admin/sacred-places` | 聖地一覧の取得・検索 |
| POST | `/api/admin/sacred-places` | 聖地の新規登録 |
| GET | `/api/admin/sacred-places/:id` | 聖地の編集対象取得 |
| PATCH | `/api/admin/sacred-places/:id` | 聖地情報の更新 |

- 全エンドポイントでBetter Authのセッションと`user.role=admin`を検証し、権限不足は`403 FORBIDDEN`とする。
- 一般公開API、ユーザー投稿API、管理APIを分離し、ユーザー投稿用`POST /api/sacred-places`を管理更新に流用しない。
- 物理削除用`DELETE`、一括CSV、承認・監査APIはMVP対象外とする。
- 画面・入力項目・受け入れ条件は[山・聖地運営管理画面 基本設計書](BasicDesign_AdminMountains.md)を参照する。
- 山の登録・編集では`mountain_search_attributes`を必須のネスト項目、`mountain_tags`を0件以上のネスト配列として受け取り、山本体と同一トランザクションで保存する。タグコードはMVPでは`autumn_leaves`と`scenic_view`に限定する。
- 属性・タグごとに`source_url`と`verified_at`を検証・保存し、推薦APIは確認済みの構造化データだけを検索根拠として使用する。
