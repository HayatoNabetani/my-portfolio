# Hayato Nabetani — Portfolio

Astro 7 + TypeScript のポートフォリオです。中央のプロフィール、淡い背景、控えめなカードと下部ナビゲーションを使ったシンプルな構成にしています。

## 開発

Node.js 22.12 以上の偶数メジャー版を使用します。

```sh
npm ci
npm run dev
npm run check
npm run build
```

`npm run dev` でページとchocoZAPログ API の両方を確認できます。`npm run build` は、Vercel 向けの静的ページとサーバー関数を `.vercel/output/` に出力します。

ホームへの書き込みが制限される環境では `ASTRO_TELEMETRY_DISABLED=1 npm run dev` のように実行してください。

## 編集

- `src/data/profile.ts`: 名前・Xの連絡先・GitHub・スキル・経歴
- `src/pages/index.astro`: 制作実績、自己紹介、ナビゲーション、テーマ切り替え
- `src/styles/global.css`: ライト／ダークの配色、レスポンシブレイアウト

テーマ設定はブラウザのlocalStorageに保存します。初回はOSのテーマに従います。InterとNoto Sans JPをローカル配信し、本文は16pxを基準にしています。外部フォントサービスやSNSの埋め込みは読み込みません。

## 個人開発と画像

機能・技術スタックはユーザーの各プロジェクトのREADMEと依存設定、nhc-toolsの公開サイトから確認しました。担当規模や定量的な成果は未提供のため記載していません。

- `public/avatar.png`: ユーザー提供のアバター
- `public/nhc-tools.jpg`: 公開サイトの実際の画面
- `public/my-duet-display-screenshot.jpg`: 起動した実アプリの待機中の設定画面。ページ内モーダルで拡大可能
- `public/my-postico-icon.png`: My Posticoの実アプリアイコン。保存済み接続情報を含むスクリーンショットは未掲載

My Duet Displayは公開GitHubリポジトリを確認できなかったため、スクリーンショットへのリンクのみ設けています。

以前生成したヒーローイラストはファイルとして残していますが、現在のページでは使用していません。

## 公開

GitHub の main ブランチを Vercel に接続し、Astro の Vercel アダプターでサイトと API をデプロイします。本番は [ポートフォリオ](https://my-portfolio-tau-nine-72.vercel.app/) です。公開ドメインが決まったら `astro.config.mjs` の `site`、canonical、OGP画像、サイトマップを設定してください。

## アイコン

技術ロゴとGitHub / XロゴはSimple Iconsを使用し、SVGをビルド時に埋め込みます。Databaseは一般的なカテゴリなので汎用のデータベースアイコンです。個人開発の装飾アイコンは、線幅・サイズを統一したSVGです。

## 個人開発一覧と経歴

個人開発は常時表示し、PCでは画像左・説明右のコンパクトな縦並び、スマートフォンでは画像上・説明下になります。Tech Stackのロゴは横に自動で流れ、ホバー中も流れ続けます。動きを減らす設定では自動スクロールを止め、手動の横スクロールに変わります。About Meはアイコン付きの項目名と本文の強弱をつけています。

Experienceは元の経歴情報を保ち、期間・会社名・役割の強弱とSVGアイコンで読みやすく整理しています。

## chocoZAPログ

ポートフォリオの About Me に累計、来店率、初回と最終の来店日時、最終来店の滞在時間、店舗別の来店回数を表示します。Google スプレッドシートの「来店記録」タブにある `id`、`entry_at`、`stay_minutes`、`shop_name` を使用し、同じ `id` は1回として集計します。滞在時間が5分以下の記録は集計から外し、空欄の記録は来店として数えます。

来店率は、累計来店回数を初回来店日から集計当日までの経過日数で割った値です。経過日数が0日の場合は「—」と表示します。日付と日時は日本時間で集計します。最終来店の滞在時間が空欄の場合は「未記録」と表示します。

ページを開くと `/api/gym-log.json` を呼び、サーバーが Google Sheets API で集計します。Vercel は取得に成功した集計を60秒間キャッシュします。シートの更新はキャッシュ期限後のアクセスで反映されます。

Google Sheets API を有効にして、元のシートを専用サービスアカウントに「閲覧者」として共有します。次の環境変数をローカルの `.env.local` または Vercel の実行環境に設定します。

- `GYM_SHEETS_SPREADSHEET_ID` にはスプレッドシート URL の `/d/` と `/edit` の間にある ID を設定します。
- `GYM_SHEETS_SERVICE_ACCOUNT_JSON` にはサービスアカウントの鍵 JSON の内容を設定します。

API が集計を取得できない場合は、`src/data/gym-log.snapshot.json` に保存した2026年12月3日取得時点の集計を表示します。ブラウザに送るchocoZAPログには、集計値と初回・最終の来店情報が含まれます。

## RingConnの心拍スナップショット

iPhoneは専用の受信APIに実測BPM、テンポ、計測時刻を送ります。ポートフォリオは同じRedisから過去3時間の記録を公開し、実測BPMを計測時刻に合わせて表示します。テンポだけで保存された以前の記録は内訳で心拍数の範囲を表示します。画面上の時刻は日本時間で、当日の推定起床時刻がある場合はアイコンのバッジを緑色にします。

Vercel の Production と Preview 環境に `UPSTASH_REDIS_REST_URL` と `UPSTASH_REDIS_REST_READ_ONLY_TOKEN` を設定します。ローカルでは `.env.local` で設定できます。

`GET /api/pulse` の `history` には過去3時間の計測記録が古い順に入ります。各記録は `tempo` と `measuredAt`、実測値がある場合は `bpm` を含みます。`wakeAt` は完了した睡眠区間から推定した起床時刻で、睡眠記録から分単位の時刻だけを公開します。対応する記録がない場合、`history` は空配列、`wakeAt` は `null` です。
