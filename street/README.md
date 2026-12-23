# 月見通り

[Tsukimi.blend](Tsukimi.blend) は Blender 5.3.1 の編集用シーンです。テクスチャはファイル内にパックしてあります。カメラは Alley（全景）、Drinks（自販機）、Condenser（室外機）、Puddles（地表）です。室外機の各回転軸は Impeller00〜05 で、Blender のフレームに連動します。

[Tsukimi.glb](Tsukimi.glb) はゲーム用の街路モデルです。Three.js 側で照明、ファンの回転、水面の反射と波紋を処理します。猫や人、室内の家具、荷物、植栽などは別のゲームオブジェクトです。GLB 単体ではゲームの見え方を再現しません。

- [district.js](district.js) が GLB の読み込みと水面の描画を担当します。通常の材質を使う Blender と異なり、ブラウザでは地面に反射用のカメラを使います。
- [lighting.js](lighting.js) で発光部のにじみを合成します。浮動小数点レンダーターゲット非対応の環境では通常描画を使用します。
- [maps/basins.jpg](maps/basins.jpg) は路地の幅 6 m、奥行き 20 m に対応しています。赤は水のたまりやすさ、緑は粗さ、青はひび割れです。赤の値は猫の濡れ判定と波紋にも使います。
- [world.js](../world.js) で当たり判定を管理しています。配置変更時は衝突用ボックスも合わせて調整してください。

## 再生成

以下はプロジェクト直下で実行します。build.py は編集用ファイルとゲーム用 GLB を上書きします。手編集したシーンは別名で保存してください。マップを作り直すときだけ macOS のヒラギノ角ゴシックが必要です。

```sh
uv run --no-project --with numpy --with pillow --with scipy python street/textures.py
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
"$BLENDER" -b --factory-startup --python-exit-code 1 -P street/build.py
"$BLENDER" -b street/Tsukimi.blend --python-exit-code 1 -P street/render.py -- 100 22 Alley Drinks Condenser Puddles
npm run standalone
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

render.py は /tmp/streetAlley.png などに静止画を出力します。別のターミナルで node test.mjs を実行すると、Chrome で単一 HTML の起動、ファンとカバーの間隔、箱への接近と着地、屋上到達を確認できます。STREET=1 node test.mjs で操作案内を隠した動画用の連番画像を /tmp に書き出します。

## ⑦の追加モデル

[details.py](details.py) はシナリオの座標で各章の追加物をまとめて作る。元の GLB と衝突用ボックスはそのまま使う。印刷物は [detail_print.py](detail_print.py) が作る。看板16面をまとめた画像、送り状、段ボールの画像は maps に保存済み。図柄を変更する場合のみ macOS のヒラギノと Pillow を入れた Python で `python3 street/detail_print.py` を実行する。

ルートから次の順で書き出す。Blender の編集用ファイル Details.blend は Git 管理外。再生成時は上書きされるため、手作業の変更は別名で保存する。隣接ビルの窓の位置は Skyline.glb の City_Lit offices から読み取る。遠景の葉は既存の journey/maps/canopy.png を使用する。

```sh
mkdir -p assets/work
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P street/details.py
gltf-transform prune street/Details.glb assets/work/Details.glb
gltf-transform validate assets/work/Details.glb
cp assets/work/Details.glb street/Details.glb
```

[details.js](details.js) は各メッシュ名の先頭からコレクション名を取得し、街・屋上以降・隠し部屋で表示を切り替える。座標の原点が異なる屋上への移行と体験版のランドリーは、ジオメトリを共有して位置を補正している。新たに歩ける範囲に物を置く場合は対応する当たり判定とカメラの動きも確認する。

## 第一章の近景モデルを更新する

リポジトリ直下で実行する。ラベル生成には macOS のヒラギノ書体を使う。Blender の再生成で既存の blend と glb が上書きされる。

```sh
python3 scripts/download-assets.py cardboard-box.gltf cardboard-box.bin cardboard-diff.jpg cardboard-arm.jpg cardboard-nor_gl.jpg
uv run --with pillow python street/machine_print.py
for name in build market details; do
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python street/$name.py || break
done
```

build.py で自販機と室外機を、details.py から parcel.py を呼んで寝床と周りの荷物を生成する。market.py 側に旧荷物を重ねないこと。寝床の当たり判定は journey/night.js に残している。開口部と床の高さを変えるときはそちらも確認する。

## 第二章の飲食店と看板

リポジトリ直下で次の順に実行する。印刷用の図案は market_print.py が shop_print.py を読み込んで生成し、market.py が shopfront.py の曲面に割り当てる。店番号は左手の4店舗と右手の4店舗を入口から順に数えた 0〜7。横丁のローカル座標に street/housing-layout.js の extension を足すとゲーム内の Z 座標になる。

```sh
uv run --with pillow python street/market_print.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python street/market.py
```

市場入口の左右にある路地の壁は district.js の laneCopy で門の奥行きまでに収めている。間口を変えたら、横丁に入る正面と、左右を振り向いた画角で最初の2店舗を確認する。湯気の位置は market.js、鍋と焼き台は market.py と shopfront.py、前面のつまみと調味料は details.py が担当する。

## 第四章のビル群と非常階段

macOS のプロジェクト直下で実行する。skyline.py は roof-detail.py の設備を組み込んで Skyline.blend と Skyline.glb を生成する。近隣ビルの位置や窓の範囲を変えた場合は、バルコニーの配置を追従させるために details.py も再実行する。

```sh
uv run --with pillow python street/skyline_print.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P street/skyline.py
GAME_URL=http://127.0.0.1:5173 FAST=1 TRAIL=1 node chapter-test.mjs
GAME_URL=http://127.0.0.1:5173 FAST=1 TRAIL=1 SHELTER=1 node chapter-test.mjs
```

roofs.json の最後の要素が非常階段の上端、下端、高低差、踏板数を決める。上下の踊り場を除く27枚の踏板と28回の高低差を使い、胴体には連続した傾斜、足には各段の高さを適用する。街路から独立した第四章のテストで昇降を4速度で確認する。点検板の可動面と階段の固定面は別々に管理している。

## ⑬-6　高架下と雨の裏道

プロジェクト直下で実行。underpass.py は viaduct.py を読み込んで Underpass.blend と Underpass.glb を出力する。後半の2コマンドは開発サーバーを起動してから実行する。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P street/underpass.py
GAME_URL=http://127.0.0.1:5173 FAST=1 RAIN_TEST=1 node chapter-test.mjs
GAME_URL=http://127.0.0.1:5173 FAST=1 RAIN_TEST=1 PIPE=1 node chapter-test.mjs
```

高架の縁は z = 0.855 / 4.645 m に各20か所、ひさしの縁は x = −0.24 m に12か所の落水点を置く。underpass.js の timed と反射シェーダーで同じ位置、周期、位相を使う。ひさしの外形を変える場合は rain-search.js の underAwning と当たり判定、underpass.js の exposureAt と雨の生成範囲も確認する。排水前後の水深、スミの映り込み、肉球の波紋は同じ反射面で描画する。
