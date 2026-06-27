# パス単2級 暗記アプリ

パス単2級の単語カード・四択テストをブラウザで使える静的PWAです。

## ローカルで使う

```sh
python3 -m http.server 4173
```

ブラウザで `http://127.0.0.1:4173/` を開きます。

## HTTPSで公開する

このアプリはビルド不要の静的サイトです。HTTPSで公開すると、スマホのホーム画面追加とオフラインキャッシュが安定して動きます。

### GitHub Pages

1. このフォルダをGitHubリポジトリにpushします。
2. GitHubの `Settings` → `Pages` → `Build and deployment` で `GitHub Actions` を選びます。
3. `main` または `master` ブランチにpushすると `.github/workflows/pages.yml` が公開します。
4. 公開URL `https://<ユーザー名>.github.io/<リポジトリ名>/` をスマホで開き、共有メニューからホーム画面に追加します。

GitHub Pagesでは `_headers` は使われませんが、Service Workerは `sw.js` のキャッシュ名を更新することで新しいファイルへ切り替わります。

### Netlify / Cloudflare Pages

公開ディレクトリはリポジトリ直下、ビルドコマンドは空でOKです。`_headers` はService Worker更新用のキャッシュ設定として使われます。

## スマホで安定して使う

- HTTPSの公開URLを開く
- iPhoneはSafariの共有メニューからホーム画面に追加
- AndroidはChromeのメニューからインストール、またはホーム画面に追加
- 初回表示後は主要ファイルが端末にキャッシュされ、通信が不安定でも学習画面を開けます

## PDFから単語データを再生成する

```sh
python3 tools/extract_pdf_words.py /path/to/input.pdf data
```

`data/passtan2-words.js` と `data/passtan2-words.csv` が更新されます。
