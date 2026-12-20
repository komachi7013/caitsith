# 主人公の猫

[Caitsith.blend](Caitsith.blend) は Blender 5.3.1 で作成した編集用ファイルです。30 fps のタイムラインで 1〜180 フレームを再生できます。骨を表示するにはオーバーレイを有効にし、アウトライナーで Rig を選択します。Groom は独立した毛のメッシュで、編集時には非表示にできます。

| フレーム | 動き |
| --- | --- |
| 1 | 待機 |
| 22 | 忍び足 |
| 62 | 速歩 |
| 88 | 走行 |
| 127 | 沈み込み |
| 130 | 踏み切り |
| 142 | 空中 |
| 155 | 着地 |

ゲームでは hero.glb から骨格、頂点カラー、顔のパーツを読み込みます。groom.js が体表に毛を生成し、hero.js が物理演算後の速度、離地時間、上下速度、着地の衝撃に応じてボーンを制御します。ゲームのまばたきと濡れによる毛の変化はランタイム専用です。Blender には移動距離を除いた骨格のサンプルと、静止状態の毛の配置を保存しています。

## 再生成

以下はプロジェクト直下での再生成手順です。make_cat.py は既存の Caitsith.blend と hero.glb を置き換えます。手作業で編集した内容は別ファイルで保管してください。

```sh
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
"$BLENDER" -b --factory-startup --python-exit-code 1 -P make_cat.py
node export-fur.mjs
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

別のターミナルで次を実行します。poses.mjs と test.mjs はローカルの Chrome を使用します。

```sh
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
node poses.mjs
"$BLENDER" -b Caitsith.blend --python-exit-code 1 -P bake.py
npm run standalone
node test.mjs
```

Three.js の座標は Y が上、前方が −Z です。Blender では Z が上、前方が +Y です。主役の制御にはボーンの名前と初期姿勢、Body メッシュ、頂点カラーが必要です。
