# 初期管理者の設定

この手順は、開発環境またはステージング環境に最初の管理者を1名だけ設定するためのものです。本番環境では実行できません。

## 前提

- 対象ユーザーが通常の新規登録を完了している
- メールアドレスが確認済みで、アカウント状態が `active` である
- `prisma migrate deploy` を実行済みである
- 管理者がまだ1人も存在しない

## 実行

PowerShellでは、バックエンドディレクトリで次を実行します。

```powershell
$env:NODE_ENV='staging'
$env:BOOTSTRAP_ADMIN_EMAIL='admin@example.com'
$env:BOOTSTRAP_ADMIN_CONFIRM='PROMOTE_FIRST_ADMIN'
npm run admin:bootstrap
```

開発環境では `NODE_ENV=development` を指定します。コマンドは対象をメールアドレスで一意に特定し、確認済みの有効な一般ユーザーだけを昇格します。別の管理者が既に存在する場合は変更せず終了します。同じメールアドレスで再実行した場合は何も変更しません。

実行後は、シェル履歴やCI/CDの一時変数から `BOOTSTRAP_ADMIN_EMAIL` と `BOOTSTRAP_ADMIN_CONFIRM` を削除してください。2人目以降の管理者追加は、承認・記録を伴う運用手順で行ってください。
