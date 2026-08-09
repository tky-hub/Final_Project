-- バッジ図鑑機能の廃止に伴い、獲得履歴を先に削除してからマスタを削除する。
DROP TABLE IF EXISTS "user_badges";
DROP TABLE IF EXISTS "badges";
