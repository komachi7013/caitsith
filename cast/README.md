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
