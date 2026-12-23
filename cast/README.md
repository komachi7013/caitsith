# 月見通りの人々

Neighbors.blend は Blender 5.3.1 の編集用ファイル。カメラ Trio、HomeFace、CookFace、WalkFace から確認できる。フレーム 1〜97 は骨格・表情を確認する動作サンプル。Neighbors.glb はゲーム用の骨格と表情つきメッシュで、ゲーム中の動作は ../people.js が猫の座標とイベントに応じて計算する。Neighbors.mp4 は Chrome で案内表示を隠し、各人物の前にカメラを切り替えて収録したゲーム映像に、オリジナルBGMを重ねたもの。

## 素材

顔・手のベース、年齢や表情の差分、肌、眉、髪は MakeHuman の CC0 素材を加工。元データの権利表示は source 内の各ファイルに残している。203号室の住人は MPFB の人体と game_engine 骨格、CC0 衣装 female_casualsuit01 を使用。体型に合わせた布の調整、ペンダント、室内用の靴下、ゲーム用の骨格への変換、ゲーム動作は本プロジェクト用に作成。

- [MakeHuman 本体のデータ](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data) の 3dobjs/base.obj と targets の macrodetails、expression/units/asian
- [MakeHuman System Assets CC0](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) の bob02、short01、short03、eyebrow001、young_asian_female、middleage_asian_male、young_asian_male

## 店主と通行人

alley/Cook.blend と alley/Walk.blend は MPFB の着衣済み素体。店主の male_worksuit01、shoes03 と通行人の male_casualsuit05、shoes06 は上記の CC0 パックから取得した。配色を調整し、既存の顔と髪に合わせた。標準ビルドは既存の npz を使う。元の形状を変更する場合は alley/generate.py の体型パラメーターを変更してから次を実行。

```sh
for role in Cook Walk; do
  /Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P cast/alley/generate.py -- "$role"
done
python3 cast/alley/maps.py
```

通行人の歩行周期は移動距離から求め、左右の膝の向きと足首の姿勢を毎フレーム計算する。ゲーム内の動作テストは開発サーバーの起動後に `GAIT=1 node people-test.mjs`。鳴き声への停止、再出発、足の接地、魚の受け渡しを検証する。

## 音楽

「路地のアンコール」は80 BPM、32小節のオリジナル曲。Python、NumPy、SciPy、ffmpeg があれば `python3 music/after-rain.py` で再生成できる。ブラウザの操作後に自動再生し、N で BGM、M で効果音を個別に切り替える。`node music-test.mjs` で通常版・単体HTMLの再生をテストする。

## 203号室

[MPFB 2.0.18](https://extensions.blender.org/add-ons/mpfb/) を Blender 5.3.1 で有効にした環境で生成。resident/Source.blend は MPFB の着衣済み素体。ゲームの髪、眼鏡、表情、仕上げ後の衣装は Neighbors.blend にある。resident/Comparison.png は左が旧版、右が新版。resident/before/Neighbors.blend は比較用の旧モデル。ゲーム実行に MPFB は不要。

通常は同梱の resident/fit.npz と maps を使う。体型の再生成時のみ resident/generate.py の params を変更し、以下を実行する。Source.blend と fit.npz が再生成される。Source.blend への手編集は自動では反映されない。衣装の色・質感の再生成には NumPy と Pillow を使う。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P cast/resident/generate.py
python3 cast/resident/maps.py
```

## 再生成と確認

テクスチャは maps に同梱。再作成時のみ Python、NumPy、Pillow と公式の CC0 アセットパックを使って `python3 cast/textures.py /path/to/makehuman_system_assets_cc0.zip` を実行する。

プロジェクトのルートで実行する。blend と glb は上書きされるので手編集したファイルは別名で保存しておく。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P cast/build.py
npm run standalone
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

別のターミナルで `node people-test.mjs`、`node apartment-test.mjs`、`node test.mjs`。ゲーム内で Q を押すと鳴き声に反応する。店主のそばで E を押すと魚を差し出す。B で203号室の窓へ移動。爪とぎとコップの落下で住人の反応が異なる。V で猫の視点に切り替えて見上げると顔がよく見える。

## ゲーム用の髪と顔（⑧-2）

ゲームでは Neighbors.blend のスタジオ用の髪を店主以外は差し替える。髪の形は hair.py のミリメートル単位のガイドで、毛束の陰影と顔立ちは portraits.js で調整する。Blender の出力手順はプロジェクト直下で以下を実行する。

```sh
blender -b --factory-startup -P cast/build.py -- --game-only
blender -b --factory-startup -P cast/hair.py
blender -b --factory-startup --python-exit-code 1 -P cast/masks.py
```

build.py はスタジオ用ファイルを維持して Neighbors.glb を再生成する。店主の短髪と鉢巻きもこのファイルに含まれる。hair.py は Hair.blend と配布用の Hair.glb を出力し、masks.py はその髪に沿って仮面の紐を配置する。各髪型は Head ボーンに取り付けるため移動や回転の原点を変更しないこと。ゲームの顔の変形は各人物のメッシュを複製した後に適用する。

髪の輪郭は hair.py の hem で隣り合う毛束の長さをまとめ、scalp の tuck で短髪の襟足を首側に丸める。頭頂の浮き毛は flyaway、襟足から散る細い毛は split で調整する。再生成後は正面に加えて、後ろ斜めから毛先と紐、横から襟足と首の隙間を確認する。

生え際の短い毛は baby、分け目は parting、前髪の細い先端は feather で生成する。sheet の width=0 は細い毛を示すUV指定で、Uは通常の毛束が −3〜−2、細い毛が −5〜−4。GLBの加工時にUVを0〜1に丸めないこと。portraits.js は毛先と細い毛の頂点バッファを本体と共有し、半透明部分だけを深度書き込みなしで重ねる。店主は short01 のアルファ値を使う。逆光の色と強さは throughLight で計算する。

開発サーバーの起動後、`HAIR_REVIEW=1 PORTRAITS=1 FRAMES=$(mktemp -d) node character-test.mjs` で同一姿勢の前髪と襟足を撮影する。off は背後の照明なし、night は暗い背景での逆光、day は明るい背景での逆光。タッチ端末向けの材質は `TOUCH_COATS=1` を追加して確認する。

上の Blender コマンドを実行する前に、[原本の取得と髪の画像の生成](../ASSETS.md#人物と植物の再生成2026年12月21日) を行う。build.py は共有フォルダ（既定は ~/work/assets、CAITSITH_ASSET_DIR で変更可能）の mh- で始まる8件を照合し、WideEyes、SoftEyes、Concern、Press の4つの表情を合成する。髪の陰影には既存の MakeHuman bob02_diffuse.png から加工した locks.jpg を使う。

ローカルサーバー起動後、人物9人の3方向と住人の反応を確認するには以下を実行する。

```sh
GAME_URL=http://127.0.0.1:5173 PORTRAITS=1 FRAMES=$(mktemp -d) node character-test.mjs
```

## 夜祭の仮面

仮面の紐の経路は、髪の表面を cast/Hair.blend から読み込んで決める。このファイルはGit管理外のため、初回と髪型を変更したときはプロジェクト直下で必ず髪、仮面の順に生成する。出力は編集用の cast/Masks.blend と配布用の cast/Masks.glb。

```sh
blender -b --factory-startup --python-exit-code 1 -P cast/hair.py
blender -b --factory-startup --python-exit-code 1 -P cast/masks.py
gltf-transform validate cast/Masks.glb
```

Resident は203号室の猫面と丸眼鏡、Cook は魚屋の恵比寿面、Pony は赤い服の通行人の狐面。路地の Curtains は烏、繁華街の Crop は狸、Waves は鹿、Lob は兎、Silver は梟、Bun は鶴。各面は同じ頭部原点を使うため、Blender での確認時には対象名で始まるコレクションだけを表示する。目の中心は目線基準で左右31 mm。目とまぶたは Neighbors.glb のものを使う。

塗装や彫刻は実形状で、細かな木目、貫入、反射は masks.js が頭部の座標から描画する。Left と Right の房の原点はそれぞれの結び目にあるため、書き出し時に座標を統合しない。頭に巻いた紐は固定し、店主以外の8人の房を減衰振り子として動かす。PORTRAITS の検査では装着対象・眼鏡・支点の固定・視線と房の変位を確認する。chapter-test.mjs の FRAMES 出力には第2章と第3章の確認用近接カットも含む。

## ⑭-3　歩行・衣服・視線・手指

- `resident/fit.py` で MakeHuman の hand と5指各3節のウェイトを保持する。肘から手首のひねりは、関節中心と頂点に同じ変換を適用する。指の曲げは静止形状に焼き込まず、`build.py` で各人物に左右計32本のボーンを追加する。各基本骨格は47本。GLBは各頂点の影響が大きい4ボーンを正規化して使う。
- `hands.js` で人差し指と小指の付け根から手のひらの向きを求め、親指と残り4指の曲げ軸を分ける。握り方、挨拶、驚き、脱力の強さに応じて指を曲げる。店主の魚は手首基準で保持し、手から離れた時点の姿勢から着地点へ補間する。接触はポーズで調整しており、各指と魚の物理衝突は計算しない。
- `../people.js` でかかととつま先を支点に足首を補正する。腕の振りと衣服の揺れを別々に減衰させ、袖と膝裏のしわを関節の動きに連動させる。視線は眼球、頭、上体の順に追従する。
- 既存の生成手順で `Neighbors.blend` と `Neighbors.glb` を同時に更新する。古い15ボーンのGLBと新しいランタイムは組み合わせない。

開発サーバー起動後に以下を実行する。HANDS は全員の手指のウェイトを検査し、主要3人の手と上体、眼球の動き、店主の魚の保持位置を確認する。HAND_CLIP=1 を追加すると、各人物3秒ずつ30fpsの全身・手元の連番画像を出力する。

```sh
GAME_URL=http://127.0.0.1:5173 HANDS=1 FRAMES=/tmp/people-hands node character-test.mjs
GAME_URL=http://127.0.0.1:5173 TOUCH_COATS=1 HANDS=1 FRAMES=/tmp/people-touch node character-test.mjs
GAME_URL=http://127.0.0.1:5173 GAIT=1 node people-test.mjs
GAME_URL=http://127.0.0.1:5173 node people-test.mjs
```
