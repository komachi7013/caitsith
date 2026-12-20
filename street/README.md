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
