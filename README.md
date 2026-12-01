<div align="center">

# <img src="./assets/logo.jpg" width="32" height="32" valign="middle" alt="logo" /> matrix-renderer

<!-- バージョン & パッケージ情報 -->
[![npm version](https://img.shields.io/npm/v/matrix-renderer.svg)](https://www.npmjs.com/package/matrix-renderer)
[![npm unpack size](https://img.shields.io/npm/unpacked-size/matrix-renderer)](https://www.npmjs.com/package/matrix-renderer)
[![npm license](https://img.shields.io/npm/l/matrix-renderer.svg)](https://www.npmjs.com/package/matrix-renderer)
[![npm downloads](https://img.shields.io/npm/dm/matrix-renderer.svg)](https://www.npmjs.com/package/matrix-renderer)

<!-- テスト & カバレッジ -->
[![CI and Publish](https://github.com/ubata-mamezou/matrix-renderer/actions/workflows/publish.yaml/badge.svg)](https://github.com/ubata-mamezou/matrix-renderer/actions/workflows/publish.yaml)
[![Coverage](https://img.shields.io/badge/coverage-95%25-brightgreen.svg)](https://github.com/ubata-mamezou/matrix-renderer)

<!-- セキュリティ -->
[![Socket Badge](https://socket.dev/api/badge/npm/package/matrix-renderer)](https://socket.dev/npm/package/matrix-renderer)
[![Known Vulnerabilities](https://snyk.io/test/npm/matrix-renderer/badge.svg)](https://snyk.io/test/npm/matrix-renderer)
[![npm provenance](https://img.shields.io/badge/provenance-verified-blue.svg)](https://www.npmjs.com/package/matrix-renderer)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/ubata-mamezou/matrix-renderer/badge)](https://scorecard.dev/viewer/?uri=github.com/ubata-mamezou/matrix-renderer)

</div>

## Overview / 概要

**A tool that generates matrix image files (PNG/SVG) from YAML.**

**Tired of updating matrix diagrams (feature matrices, roadmaps, dependency tables) in Excel or drawing tools? They easily get outdated and are impossible to track via Git diffs.**
**matrix-renderer allows you to manage your matrix data in plain YAML and automatically renders structured images (PNG/SVG). Keep your documentation close to your code and fully automated.**

YAMLからマトリクスイメージファイル（png/svg）を生成するCLIツールです。  

マトリクス図（カバレッジ表、機能一覧、ロードマップなど）をExcelやDraw.ioで管理していませんか？それ、すぐに古くなり、Gitでの差分管理もできません。
matrix-rendererは、プレーンなYAMLテキストをGitで管理するだけで、構造化されたマトリクス画像（PNG/SVG）を自動生成します。コードとドキュメントの乖離をなくし、ドキュメンテーションを自動化（Doc as Code）するための軽量ツールです。

![sample](output/landscape.png)

[ショーケース](https://ubata-mamezou.github.io/matrix-renderer/)
[OpenSSFスコア変遷](https://ubata-mamezou.github.io/matrix-renderer/scorecard/)

**指定可能な値**
* タイトル
* イメージ幅
* X軸のラベル、テキスト、色、段組み
* Y軸のラベル、テキスト、色、段組み
* プロットするアイテムのテキスト、配置行、X軸に対応した幅指定、色、URL、アイテム間の前後関係
  
## glossary / 用語

![用語説明](assets/glossary.drawio.png)

* X軸: X軸方向にあたるラベルのこと。マトリクスの列に該当します。
* Y軸: Y軸方向にあたるラベルのこと。マトリクスの行に該当します。
* アイテム: マトリクス内に配置するボックスのこと。
* ルートラベル: 最上部に位置するラベルのこと
* リーフラベル: 最下部に位置するラベルのこと

## ✨ Key Features / 主な特徴

* Git-Friendly (Doc as Code): マトリクス構造をYAMLで記述するため、差分（diff）が明確で、レビューやバージョン管理が容易です。
* CI/CD Integration Ready: GitHub ActionsなどのCIワークフローに組み込むことで、YAMLの変更を検知してイメージファイルを自動で再帰的にアップデート可能です。
* Interactive SVG: 生成されたSVG内のアイテムにはハイパーリンクを埋め込み可能。ドキュメントから詳細ページへの動線を作れます。

## Effective Usage and Important Considerations / 効果的な使い方と注意点

* **YAMLをマスターにする**: 変更はYAMLへ反映し、画像はいつでも再生成できる成果物として扱ってください。
* **出力形式を使い分ける**: 拡大しても鮮明でリンクも利用できるSVGと、SVGを許可しない環境でも表示しやすいPNGを用途に応じて選択してください。
* **リンクの公開範囲を確認する**: SVGのリンク先が、図を見る利用者がアクセスできるURLか確認します。SVGの表示環境によってはリンクが制限される場合があります。
* **図の適正な大きさを保つ**: 項目や軸ラベルを増やしすぎると、画像が読みにくくなるため、情報量が多い場合は複数のマトリクスへ分割してください。
* **生成物の管理方針を決める**: 画像をGitへコミットする方法と、CI/CDで生成して公開成果物に含める方法があります。YAMLと画像の不整合を避けるため、どちらを正とするかチームで統一します。

## Environment / 動作環境

* Node.js 24+

## 🚀 How to use / 利用手順

1. マトリクス設定ファイルを作成する
   マトリクスを作成するための設定値を定義したファイルを作成します。
      * テンプレートは[こちら](docs/ja/template.md)
      * サンプルは[こちら](#️-sample--サンプル)
2. イメージファイルを生成する
   用途に合う[コマンド](docs/ja/command.md)を使用してイメージファイルを生成します。

## ⌘ Command / コマンド

イメージファイルを生成するコマンド例です。  
使用可能なコマンドパターンはこちらを参照してください。
* [CLI Commands](docs/en/command.md)
* [CLIコマンド](docs/ja/command.md)

```sh
npx matrix-renderer render -- example.yaml --out output/rename --out-type svg --lang ja
```

## 🛠️ YAML template / YAML設定テンプレート

マトリクスの設定ファイル仕様はこちらを参照してください。
* [YAML Configuration Template](docs/en/template.md)
* [YAML設定テンプレート](docs/ja/template.md)

## 📋 Sample / サンプル

### GitHub Actionsへの組み込み例

[ショーケースのワークフロー](.github/workflows/_showcase.yaml)は、ご自身のリポジトリで画像生成を自動化するときの参考にできます。
* チェックアウト、Node.jsの準備、`Render examples with the published package` ステップを参照し、入力パスや起動条件を用途に合わせて変更してください。
* 日本語を含むPNGには、日本語フォントの準備も必要です。  

### Show case

[ショーケース](https://ubata-mamezou.github.io/matrix-renderer/)では、公開最新版で生成したPNG・SVGと入力YAMLを並べて確認できます。使用したバージョンもページに表示しています。

### 設定ファイルと生成例

[`examples/`](examples/)に入力ファイル、[`output/`](output/)に生成したイメージファイルを格納しています。

|サンプル名|サンプル|備考|
|---|---|---|
|年間イベントの開催・実施時期（月単位）|[YAML](examples/annual-events.yaml)　[PNG](output/annual-events.png)　[SVG](output/annual-events.svg)||
|CNCF Landscape ピックアップ|[YAML](examples/cncf-landscape.yaml)　[PNG](output/cncf-landscape.png)　[SVG](output/cncf-landscape.svg)||
|障害対応で参照する手順・ツール|[YAML](examples/incident-response.yaml)　[PNG](output/incident-response.png)　[SVG](output/incident-response.svg)||
|開発フェーズ|[YAML](examples/landscape.yaml)　[PNG](output/landscape.png)　[SVG](output/landscape.svg)||
|花粉濃度の季節傾向|[YAML](examples/pollen-seasons.yaml)　[PNG](output/pollen-seasons.png)　[SVG](output/pollen-seasons.svg)||
|プロジェクト管理ツール開発ロードマップ|[YAML](examples/project-management-roadmap.yaml)　[PNG](output/project-management-roadmap.png)　[SVG](output/project-management-roadmap.svg)|before-itemの指定例|
|旬の食材カレンダー|[YAML](examples/seasonal-produce.yaml)　[PNG](output/seasonal-produce.png)　[SVG](output/seasonal-produce.svg)||
|社内標準テクノロジー・カタログ|[YAML](examples/technology-radar.yaml)　[PNG](output/technology-radar.png)　[SVG](output/technology-radar.svg)||

## 📰Articles / 関連記事

* [作図ツールで作るマトリクス図のメンテがつらいのでYAMLから自動生成するCLIツールを作りました](https://developer.mamezou-tech.com/blogs/2026/10/29/introduction-tool_matrix-renderer/)

## 📘Developer Guide / 開発者ガイド

* [Developer Guide](docs/en/development.md)
* [開発者向けガイド](docs/ja/development.md)
