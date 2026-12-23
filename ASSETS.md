# 制作用素材と配布データ

ゲームの起動、npm run build、Cloudflare での配布には、以下の制作用ツールも共有素材フォルダも不要。ゲームが参照する GLB や画像は既存の street、journey、cast などに置き、Git に含める。共有フォルダへのシンボリックリンクは配布に使わない。

## 採用状況（2026年12月21日確認）

| 素材・ツール | 取得・使用の記録 | ゲームへの反映 |
| --- | --- | --- |
| MakeHuman・MPFB | 12月20日の初回コミットに人物用素材を収録。詳細は [人物の制作手順](cast/README.md) | 住人、店主、通行人に使用。顔の生成は cast/base.py が cast/source/base.obj を参照 |
| makehuman-base | 12月21日に共有フォルダへ保存。SHA-256 は上記の既存原本と一致 | 照合済み。同じ形状のため、取得による外観の変化はない |
| Poly Haven | 12月20日の初回コミットに Forest Ground 04 と Japanese Cedar Bark を収録 | journey/dawn.py が最終章の地面、樹皮、草原に使用 |
| ambientCG | 共有フォルダと台帳に取得記録なし | 新規採用は確認できず |
| Poly Haven HDRI | ⑬-1で実写3点を共有フォルダに取得 | 反射と間接光に利用。詳細は末尾に記載 |
| glTF Transform | 12月21日に street/Tsukimi.glb の構造を validate で確認 | このファイルでは検査のみ。法線マップ用の接線を実行時に生成する警告あり |
| MakeHuman 表情8点 | 12月21日、CC0 の変形データを取得 | cast/build.py で目・眉・口元の反応を Neighbors.glb に収録 |
| Poly Haven 植物4種 | 12月21日、原本27ファイルを取得 | scripts/pack-botany.py で軽量化し、journey/botany.js で配置 |
| KTX-Software | 変換用スクリプトを用意 | 配布版での KTX2 採用なし |

assets-manifest.json は共有フォルダに取得する原本の一覧。既存の全採用素材は網羅していない。新規採用時は取得日、制作スクリプト、反映先と確認結果をこの表に追記する。

## 全章の質感調整と接地確認（2026年12月21日）

[Poly Haven の CC0 素材](https://polyhaven.com/license) 6種を追加。各素材の 1K JPEG 3枚を共有フォルダに保存し、配布元の MD5 と照合して SHA-256 を台帳に記録した。ゲームが読むのは street/maps の加工済み JPEG 6枚（合計約 2.32 MiB）。R に色の明暗、G に粗さ、B に高さの変化を格納し、既存の色を保って陰影と反射を加える。高さはシェーダーで法線に反映し、衝突用の形状は変えない。

| 配布元 | 加工後 | 実装と使用場所 |
| --- | --- | --- |
| [Asphalt 02](https://polyhaven.com/a/asphalt_02) | aggregate.jpg | street/district.js の濡れた路面、第五章の Bitumen |
| [Concrete Wall 004](https://polyhaven.com/a/concrete_wall_004) | castwall.jpg | 路地と横丁の壁、203号室の壁、高架の橋脚 |
| [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) | oakgrain.jpg | 店舗の木部、アパートの家具、橋の床材 |
| [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02) | oxidation.jpg | 金具、屋上の鉄部、高架、橋の鉄骨 |
| [Grass Ground](https://polyhaven.com/a/grass_ground) | meadow.jpg | 最終章の Pasture |
| [Denim Fabric](https://polyhaven.com/a/denim_fabric) | weave.jpg | 住人・店主・通行人の衣服、室内の織物 |

再生成には次を実行する。配布用のビルドでは実行不要。

```sh
python3 scripts/download-assets.py {asphalt_02,concrete_wall_004,oak_veneer_01,rusty_metal_02,grass_ground,denim_fabric}-{diffuse,rough,displacement}
uv run --with pillow python scripts/pack-surfaces.py
```

Blender 5.3.1 で street/details.py、make_cat.py、apartment/build.py を再出力。Details.glb は gltf-transform dedup --materials false で整理後 validate を実行し、エラー・警告ともに0件。hero.glb はスキン付きメッシュの親階層、Apartment.glb は実行時の接線生成に関する警告が残る。いずれも検証エラーは0件。

動作確認には開発サーバーと別途 4174 番の配布版プレビューを使う。出力先は実行ごとに分ける。

```sh
export GAME_URL=http://127.0.0.1:5173
export FAST=1
FRAMES=$(mktemp -d) node chapter-test.mjs
HOME_TEST=1 CUP_TEST=1 FRAMES=$(mktemp -d) node chapter-test.mjs
RAIN_TEST=1 PIPE=1 FRAMES=$(mktemp -d) node chapter-test.mjs
FRAMES=$(mktemp -d) node character-test.mjs
PORTRAITS=1 FRAMES=$(mktemp -d) node character-test.mjs
node pwa-test.mjs
```

## Mac での準備

- Python 3.9 以上、curl、Blender と MPFB を使用。
- Node.js 24.19.0 で `npm install -g @gltf-transform/cli@4.5.1`。nvm で Node を切り替えると別のグローバル環境になる。
- [KTX-Software 4.4.2](https://github.com/KhronosGroup/KTX-Software/releases/tag/v4.4.2) の Mac 向け CLI を使用。この Mac では ~/.local/opt/ktx-4.4.2 に本体とライブラリ、~/.local/bin にコマンドを配置。
- `gltf-transform --version`、`ktx --version`、`toktx --version` で確認できる。

## 原本の取得

共通の保存先は ~/work/assets。別の場所に置く場合は環境変数 CAITSITH_ASSET_DIR でリポジトリ外のパスを指定する。polyhaven、ambientcg、makehuman、hdri の下に素材ごとに版や解像度を分けて保存する。

```sh
python3 scripts/download-assets.py
python3 scripts/download-assets.py makehuman-base
python3 scripts/download-assets.py --verify makehuman-base
```

引数なしで登録済み一覧を表示する。取得する ID は空白区切りで複数指定できる。既存ファイルは照合だけ行う。--verify は通信しない。取得した ZIP の展開や MPFB への取り込みは別工程。既存の cast/source などは従来の再生成手順のため残してある。

新規素材は必要になった時に [Poly Haven](https://polyhaven.com/license)、[ambientCG](https://docs.ambientcg.com/license/)、[MakeHuman](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) などの配布条件を確認する。公式配布物を確認し、`shasum -a 256 ファイル名` で照合用ハッシュを記録する。assets-manifest.json に次の項目を持つ ID を追加する。

- path は共有フォルダからの相対パス。版またはハッシュを含め、別の版と重複させない。
- source は素材ページ、url は公開 HTTPS ダウンロード URL。固定版を優先し、認証情報や期限付きリンクは記録しない。
- license は利用条件の識別子。必要なクレジットやライセンス文書も配布物に含める。
- sha256 は原本の SHA-256 全桁。再取得で不一致になった場合は旧版を保持し、配布元の変更を確認する。

## ゲーム用 GLB の試作

```sh
python3 scripts/optimize-assets.py journey/Railcar.glb assets/work/train.glb --size 1024
gltf-transform inspect assets/work/train.glb
python3 scripts/optimize-assets.py journey/Railcar.glb assets/work/train-gpu.glb --size 1024 --ktx2
```

通常版は PNG・JPEG の辺を最大 2048 px（--size で変更可能）に制限し、重複データを整理する。出力先は毎回新しい名前を指定する。25 MiB を超える候補は保存しない。

--ktx2 は GPU 圧縮用の UASTC 試作。配布容量が増える場合もある。現行のゲームには KTX2Loader の設定がないため、本番採用時はデコーダーの配布とオフライン対応を行い、端末上で描画とメモリ使用量を検証する。

新しい .blend、assets/raw/、assets/work/ は Git 対象外。制作原本は別途バックアップする。候補の見た目、材質名、骨格、当たり判定を確認してから採用データだけをゲーム用パスへ移し、npm run build で確認する。

## 人物と植物の再生成（2026年12月21日）

[MakeHuman 表情データ](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets/expression/units/asian) と [Poly Haven の CC0 モデル](https://polyhaven.com/license) を使用。原本は共有フォルダに置く。下記はプロジェクト直下で実行し、取得済みの場合は download-assets.py に --verify を付けて照合できる。加工には glTF Transform 4.5.1 と Pillow を使用した。

```sh
python3 scripts/download-assets.py $(python3 -c 'import json; print(*(k for k in json.load(open("assets-manifest.json")) if k.startswith(("mh-", "potted_plant_02-", "grass_medium_01-", "fern_02-", "dandelion_01-"))))')
uv run --with pillow python scripts/pack-botany.py
blender -b --factory-startup -P apartment/build.py
blender -b --factory-startup -P journey/dawn.py
```

- [Potted Plant 02](https://polyhaven.com/a/potted_plant_02) の葉を Houseplant.glb に収録。室内とベランダの既存の鉢に合わせる。
- [Grass Medium 01](https://polyhaven.com/a/grass_medium_01) と [Fern 02](https://polyhaven.com/a/fern_02) の各2株を Grasses.glb と Ferns.glb に収録。街と最終章で共有する。
- [Dandelion 01](https://polyhaven.com/a/dandelion_01) は2株を選び、形状を軽量化して Dandelions.glb に収録。草原の近景に配置する。
- 植物4点は透過マスクを色画像に統合し、接線を計算して検証する。髪の陰影用の cast/maps/locks.jpg も同時に出力する。人物の再生成は [cast の手順](cast/README.md) を参照。

## 近景の造形資料（2026年12月22日）

下記は写真検索で参照した資料。検索結果の写真説明・製品情報を含む。写真そのものは保存・再配布せず、形状と質感は Blender と Three.js で制作した。新たな原本のダウンロードは不要。

| 参考資料 | 制作箇所と反映内容 |
| --- | --- |
| [VERY のまとめ髪](https://veryweb.jp/beauty/593796/)・[ケーブル編みのネックウォーマー](https://mall.kinarino.jp/item-127333) | cast/hair.py でポニーテールの根元と後れ毛を作成。cast/wardrobe.py の襟とスヌードに編み方向の UV を付け、people.js で編み目を描画 |
| [茶トラの近接写真](https://lostpet.jp/34017)・[猫の顔の写真](https://nekochan.jp/column/article/35763) | make_cat.py のひげの扇状の広がり、鼻孔、鼻下の溝。hero.js が鼻先の表面を描画。野良猫は strays/build.py で体格に合わせて再生成 |
| [室外機の設置写真](https://curama.jp/364300012/blog/f268c7af-7464-4ea5-9afb-a7b67c12ae8c/)・[ダイキンの室外機写真](https://store.shopping.yahoo.co.jp/dejiemon/s71xtfxv-w.html) | street/build.py と street/skyline.py の据付部、グリル、羽根。路地では半径と奥行きの寸法を生成時に検査 |
| [WEB魚図鑑のマサバ](https://zukan.com/fish/leaf60057) | street/fish-run.js の紡錘形の胴、背側の縞、ひれとえら。店主と猫で同じ形状を使用 |
| [圧着スリーブ](https://www.staalkabelstunter.com/de/drahtseilpressklemmen-kupfer-2mm-50st.html)・[マックスプルのウインチ製品資料](https://www.maxpull.co.jp/pdf/Hand%20winch%20catalog_202104.pdf#page=23) | street/pull-cord.js の金具と撚り、street/roof-run.js の巻き胴と回転軸。端点を維持しながら握り輪を動かす |

人物は [cast の再生成手順](cast/README.md)、猫は [主人公](HERO.md) と [野良猫](strays/README.md)、路地は [月見通り](street/README.md) を参照。衣装と屋上はプロジェクト直下から Blender のバックグラウンド実行でそれぞれ cast/wardrobe.py と street/skyline.py を指定する。

## ⑬-1 実写の環境光と反射

Poly Haven の [CC0](https://polyhaven.com/license) HDRI を使用。原本は共有素材フォルダで管理し、配布元の MD5 と照合済み。再取得時は assets-manifest.json の SHA-256 で確認する。

| 参照写真 | 使用場所 |
| --- | --- |
| [Modern Evening Street](https://polyhaven.com/a/modern_evening_street) | 夕暮れから夜の路地、繁華街、住宅街、屋上、高架下 |
| [Lythwood Lounge](https://polyhaven.com/a/lythwood_lounge) | 203号室の暖色の環境光。窓を通る位置で街と混合 |
| [Meadow 2](https://polyhaven.com/a/meadow_2) | 月見川から駅、森、草原にかけて夜明けの進行に応じて混合 |

```sh
python3 scripts/download-assets.py modern_evening_street-hdr lythwood_lounge-hdr meadow_2-hdr
uv run --with pillow --with numpy python scripts/pack-light.py
```

street/maps/radiance.png は線形輝度を平方根で圧縮したデータ。256×128 の画像を1か所につき4枚、粗さ 0.10、0.32、0.54、0.76 の順に縦に格納。sRGB 変換と自動ミップマップを無効にする。金属、陶器、木部などの反射と間接光に使う。水面は現地のジオメトリを反転描画し、空や灯りの反射を視線と波の向きで調整する。街灯下の猫は接地影の位置と幅を光源から推定し、夜明けには既存のシャドウマップに引き継ぐ。

## ⑬-2　第一章の荷物と街路設備

[Cardboard Box 01](https://polyhaven.com/a/cardboard_box_01) は Poly Haven の [CC0](https://polyhaven.com/license) モデル。1K の glTF、バッファ、色・ARM・法線の各画像を外部の素材置き場に取得する。street/parcel.py で荷物3個の寸法と向きを調整し、Details に格納。猫の寝床は別途造形した。

[自販機の操作部](https://commons.wikimedia.org/wiki/File:Soft_drink_vending_machine_in_Japan_03.jpg) と [室外機の配管施工例](https://airconsyokunin.blogspot.com/2019/12/no1092-i.html) は造形の参考写真。写真自体は配布物に含めていない。商品ラベルと機器の表示は street/machine_print.py で生成する。

## ⑬-3　月見横丁

[新宿西口 思い出横丁](https://www.gotokyo.org/jp/spot/63/index.html) と [五十鈴の店先](https://4travel.jp/dm_shisetsu_tips/14305692) を配置と照明の参考にした。写真は配布物に含めていない。暖簾、提灯、酒瓶ラベルと品書きはオリジナルで、street/maps/shopfront.jpg にまとめている。暖簾の織り目、木部の木目、厨房の金属には既存の Poly Haven 由来の素材を street/photo-maps.js 経由で適用する。

## ⑬-4　桜ヶ丘・朝凪荘と203号室

[市川荘の外観写真](https://realestate.yahoo.co.jp/rent/detail/000001166375e6ac27947ceafbbc951853e6e7904b3e/) と [学生寮の室内写真](https://global.udn.com/global_vision/story/8664/1381937) は、集合住宅の外観とテーブル周りの生活小物の参考。写真はゲームに収録していない。表札、回覧、書籍、クッションなどの図案は scripts/print-home.py で作成した架空のもの。street/maps/residential.png と apartment/maps/living.png をそれぞれ Blender にパックする。木部、布、外壁の微細な凹凸は既存の Poly Haven 素材を street/photo-maps.js から利用する。

## ⑬-5　ビル街と非常階段

[屋上の高架水槽と架台](https://ameblo.jp/umegaokajp/entry-12014016577.html)、[鉄骨外階段の施工例](https://www.nankou-oita.com/archive/archive057.html)、[新宿NSビルの夜景](https://www.el-wind.info/nv-spot/tokyo/sjkNSBLD/) を造形と窓明かりの参考に使用。写真の収録はなし。street/maps/skyline.jpg と roofworks.png は street/skyline_print.py で生成。鉄部とコンクリートの表面には導入済みの Poly Haven 由来の粗さや凹凸のデータも利用している。

## ⑬-6　月見高架橋と雨の裏道

[平永橋架道橋の写真](https://citywalk2020.hatenablog.com/entry/2024/05/30/100000) を鋼材の取り合いと風化、[雨の路地裏](https://note.com/tomaki/n/ne3cf914dc7ea) を濡れた路面の光の参考に使用。写真はゲームに収録していない。高架の補強材、配管、ひさしは street/viaduct.py で生成。排水口のチラシは架空の祭りを題材にしたオリジナルで、street/rain-search.js が描画する。

## ⑬-7　月見川・こもれび駅・朝日ヶ丘

[畝傍駅の訪問記](https://www.railwaystation.jp/ekisya/unebi.html) の木造の軒と掲示板の記述を駅舎の参考にした。写真は収録していない。既存の komorebi.jpg を待合室や行先表示にも利用。倒木と枝には導入済みの Poly Haven の Japanese Cedar Bark、林床には Forest Ground 04 を使用。落ち葉や枝の配置は固定シードで再現できる。

プロジェクト直下で次の2本を実行すると編集用の blend と配信用の glb を再生成できる。dawn.py は同じディレクトリの crossing.py を読み込む。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P journey/dawn.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P journey/railcar.py
```

レール中心は x = 4.67 ± 0.73 m、上端は y = 0.085 m。車輪の軸高は 0.422 m、半径は 0.337 m。パンタグラフ上端と接触線下端は 4.74 m。線路や架線を動かすときは outskirts.js、crossing.py と railcar.py を合わせる。倒木の低い区間は x = −1.72 ～ −0.37 m。枝を移動するときは first-light.js の当たり判定を確認する。
