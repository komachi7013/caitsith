# CAITSITH ｜ 203号室

路地の室外機を4台登り、右の窓から室内へ。B で室内の小物と爪跡をリセットして窓から再開できる。窓の正面がソファ、右手がローテーブル、左手が本棚。E は対象の近くで表示される。マグを落とすと住人が猫をベランダに戻す。M で音を切り替える。

## 再生成

プロジェクトのルートから実行する。Blender 5.3 で生成を確認。テクスチャは同梱してあり、変更時だけ Python の Pillow・NumPy・SciPy とヒラギノ角ゴシック W6 が必要。Blender ファイルは画像をパック済み。

```sh
python3 apartment/textures.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P apartment/build.py
npm run standalone
```

build.py は Blender の編集用ファイルとゲーム用 GLB を同時に生成する。再生成で手編集を上書きするため、手作業で編集したファイルは別名で保存する。原点と軸の変換は primitives.py で共通化。ゲームの床高は 2.5 m。カップの親ノード TeaCup と各家具の位置は room.js、physics.js、main.js の衝突判定やアクションに使う。

## 確認

別ターミナルで npm run dev -- --host 127.0.0.1 --port 5174 --strictPort を起動しておく。

```sh
node apartment-test.mjs
node test.mjs
```

Apartment.mp4 は Chrome のゲーム画面から操作表示を隠した無音の録画。Living.png、Shelf.png、Tea.png は Blender Cycles による静止画。

## 第三章の住宅街と室内を再生成する

リポジトリ直下で実行。文字組みには macOS のヒラギノを使う。部屋の装丁と住宅街の掲示を別々の画像にまとめ、各シーンの中で共有している。

```sh
uv run --with pillow python scripts/print-home.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P street/housing.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P apartment/build.py
```

掛け時計は Blender で23時に設定。HourHand と MinuteHand の原点を針の軸に置き、実行時には room.setTime が空の時刻から両方の角度を決める。コップと一緒に動く装飾は Mug コレクションに置き、コースターは Tea table 側に残す。ラジオの上の鉢を移動するときは journey/botany.js の indoorPots も合わせる。

第三章を重点的に検証する場合は開発サーバーを起動して次を実行する。

```sh
GAME_URL=http://127.0.0.1:5173 HOME_TEST=1 FAST=1 node chapter-test.mjs
GAME_URL=http://127.0.0.1:5173 HOME_TEST=1 FAST=1 CUP_TEST=1 RESUME_ROOM=1 node chapter-test.mjs
```
