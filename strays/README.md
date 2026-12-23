# 路地の3匹

AlleyCats.blend は Caitsith.blend の39本のボーンと被毛をもとにした編集用シーン。Sumi、Mugi、Hachi のコレクションごとに体格、毛色、瞳とアクションの再生速度を調整。AlleyCats は集合カメラ。SumiFace、MugiFace、HachiFace は個別カメラ。

⑫-8 以降、角膜とまぶたのシェイプキーは同じ顔幅で変形します。顔幅を変更する場合は build.py の face と alley.js の faceScale を合わせてください。虹彩の色はゲーム側の iris、通常時の開眼率は relaxed です。

ゲームは各 GLB のスキンと頂点カラーを読み込み、groom.js で被毛を生成する。胴の幅と顔の形はモデルに含み、全長や肩高の倍率は alley.js の size で適用する。歩幅、前足の上げ方、胴の揺れ、しっぽ、まばたき、あいさつは hero.js と alley.js で制御する。voice.js が音声を合成する。Blender のタイムラインには歩行やジャンプの見本を収録。プレイヤーに応じた動きはブラウザで確認する。

- 洗濯機の前の箱にいるハチには地面から近づいて E。まばたきに応じて飛び降りた後、もう一度 E で鼻を寄せる。さらに E で頬ずり。
- 左側をゆっくり歩くムギは、初対面で鼻を近づけてくれる。
- 室外機のスミは奥へ進むと屋上まで先導する。屋上でも交流できる。
- Q で鳴く。近くの猫が返事をする。R で3匹の位置と親しさを初期化。

プロジェクトルートからの再生成は以下の通り。編集済みファイルを残す場合は事前に別名保存する。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup Caitsith.blend --python-exit-code 1 -P strays/build.py
npm run standalone
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

別ターミナルで node strays-test.mjs を実行。MOVIE=1 node strays-test.mjs は確認用の連番を /tmp に書き出す。AlleyCats.mp4 は案内表示を非表示にして3か所で収録した無音のゲーム映像。Greeting.jpg と Mugi.jpg は同じ映像からの抜粋。
