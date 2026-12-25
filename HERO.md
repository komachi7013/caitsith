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

ゲームでは hero.glb から骨格、頂点カラー、顔のパーツを読み込みます。groom.js が体表に毛を生成し、hero.js が物理演算後の速度、離地時間、上下速度、着地の衝撃に応じてボーンを制御します。Blender には移動距離を除いた骨格のサンプル、まぶたのアニメーション、静止状態の毛を保存しています。瞳孔と視線の変化、濡れた毛の質感はゲーム側で描画します。

## 主人公の顎・まぶた・肩甲骨・骨盤（⑰-3）

- `make_cat.py` は顔を整形した後に Skull のウェイトの一部を Mandible に渡す。ゲームでは `cat-mouth.js` の開口量と顎先までの距離から回転角を求める。新しい骨格では `groom.js` が同じ開口分を再度引き下げないようにする。
- UpperLidL/R・LowerLidL/R は目頭と目尻を固定し、まばたきの途中で縁と短毛を一緒に回転させる。閉じた位置は従来の Shut キーで決める。
- `hero.js` では肩甲骨の先端が荷重に遅れて動き、骨盤のひねりが腰に伝わる。脚が届きにくいときは足首の向きと肩・股関節の位置を調整し、遊脚と空中でだけ足先を引く。
- 開発サーバーの URL を GAME_URL に設定して `VOICE=1 node character-test.mjs` で顎先の移動、閉口、まぶたの回転と比較画像を確認する。`PROFILE_VIEW=1 PROFILE_ALL=1 node character-test.mjs` は4匹の歩行を撮影する。`node poses.mjs` は180フレームで左右の上腕・前腕・大腿・下腿の長さを検査してから Blender 用のデータを保存する。

## 主人公の四角面と再生成（⑰-2）

`make_cat.py` の `retopologize` は、結合した原型を投影先として残し、顔と脚の曲がる範囲を一時的に拡げて左右対称のQuadriFlowを実行する。正中線を溶接し、元の縮尺に戻して体表へ投影する。Blender内のメッシュデータ `FelineCage` は細分化・細部の造形前の13,438四角面を保存したもの。シーン外の独立したデータで、編集内容は自動的に Body へ反映されない。Body は1段の細分化と再投影、顔と体の造形を経た53,752四角面。ゲームの被毛は頂点カラーを参照し、目とまぶたには専用のUVがある。

主人公だけを更新する場合は下記の再生成手順で `strays/build.py` を省略し、姿勢取得・焼き込み・姿勢検証の各コマンドに `QUICK=1` を付ける。座りと香箱の差分は毎回新しい頂点順で取り直す。Chromeの `POSTURE=1` 検証では主人公のGLBの胴体についても、辺を共有する三角形の向きと数、オイラー標数を確認する。UVの継ぎ目で頂点を分割する場合はこの検査で同一位置の頂点を対応付けること。

## 主人公の顔と目（⑫-1・⑫-2）

make_cat.py で頬骨、鼻筋、ひげ袋、眼窩を整形し、左右の角膜と上下のまぶたを別々に生成します。まぶたの短い毛も同じシェイプキーで動きます。開き具合の基準は Basis が100%、Relax が72%、Squint が36%、Shut が0%です。Blender で単独の形状を確認するときは、ほかのキーを0にしてください。

hero-face.js が動作や疲労、濡れ具合から目の開きを決め、hero.js から受け取る瞬きや睡眠の閉じ具合を反映します。瞳孔は journey/atmosphere.js の時間帯に連動します。局所的な看板や街灯の明るさは計測していません。スミ・ムギ・ハチも同じまぶたの制御を使い、顔幅、虹彩の色、平常時の開き方を strays/alley.js で個別に設定します。

開発サーバーが5173番で動作していれば、次のコマンドで表情を比較できます。タッチ端末相当では TOUCH_COATS=1 を、7秒の連番画像も出力するときは FACE_CLIP=1 を追加します。

```sh
COATS=1 FACE_REVIEW=1 FRAMES=$(mktemp -d) node character-test.mjs
```

## 座位の胸・前脚・腰の補正（⑫-22）

肩と肘を胸の後方へ移し、座位も歩行時と同じ二節の逆運動学で前脚を解きます。着座時には対角の足を時間差で引き、手を上げる毛づくろい中は着座補正を弱めます。

座った状態での胸と脚の肉付きは、ゲーム用の GLB に追加した頂点属性で補正します。Blender の元の骨格と立ち姿を保つため、補正はゲーム側でスキニング後に適用します。通常の Blender の表示にはこの補正は出ません。groom.js は各毛根がある三角形から位置と法線の補正を補間します。

下記の再生成手順で GLB を出力した後に座位の補正を焼き込みます。BAKE_SIT の取得中は補正前のスキニング結果を使います。頂点順序、体型、関節位置を変更した場合は4匹とも取り直します。POSTURE で bench、sit0、sit3、sit2 の画像を確認できます。

## 耳と鼻の接合・座位の後ろ脚（⑫-21）

耳の内側は再メッシュした体表の最近点に沿わせ、三角形の頂点のウェイトを補間します。鼻の外周は鼻筋の表面へ巻き込みます。耳を伏せた状態は POSTURE=1 の opposite、turned、front で確認できます。sit0 と sit3 は同じ着座を左右から見たものです。

座位では股関節から足根までの軸を中心に膝の曲がる面を回転します。TAIL_REVIEW=1 は後ろ脚の各節の長さ、足と尻尾の距離、尻尾の芯の高さを検査します。POSTURE=1 は毛の下の体表と床の間隔を検査します。strays/build.py の尻尾の太さを変える際は strays/alley.js の tailRadius も揃えてください。

関節の配置は [Australian Cat Federation の骨格図（8ページ）](https://www.acf.asn.au/notices/notices/Documents/ACFFelineTerminology%20-%20July2024.pdf#page=8)、姿勢の区別は [ねこのきもちの座り方の解説](https://cat.benesse.ne.jp/withcat/content/?id=143934) を参照しています。角度や接地の許容値はゲームモデル用の設定です。

## 横顔と肩の輪郭（⑫-20）

鼻・ひげ袋・あごを一緒に後退させ、目の下から鼻先への傾斜を整えました。肩の上部は胸郭の断面に沿わせ、前脚の影響が肩甲骨に向かって弱くなるようにしています。負荷に応じた肩の動きは groom.js で加えます。POSTURE=1 では4匹の立位・座位・香箱座りで、左目と鼻の中心の前後方向の差も検査します。許容範囲は今回のモデルの回帰検査用です。

## 座り姿勢・香箱座り・背中の変形（⑫-18〜⑫-19）

⑫-19 では首が縮む姿勢で胸郭から頭までの向きを首の回転に反映します。座るときは手首に対して肘の位置を決め、毛づくろいで上げる前足はこの補正から外します。香箱座りでは手首を足先より上に保ちます。姿勢テストでは立ち姿・座位・香箱座りの頭部を同じ倍率で撮影し、鼻と左目のバウンディングボックスの中心間距離が立ち姿から変化する割合も1％未満に収まるか検査します。

座るときは骨盤を前へ寄せ、膝と飛節を畳み、胸の下に前足をそろえます。休むときは手首を内側に折り込み、体格に合わせて腹部の高さを調整します。背骨の回転は隣接する複数の関節の位置から求め、胸郭と腰のウェイトを広い範囲で重ねています。

`POSTURE=1 FRAMES=/tmp/cat-posture node character-test.mjs` で4匹の姿勢を3方向から撮影します。床に対する体表の高さと、歩き始めの45フレームで背中の高さが急変していないかを検査します。後者は背中中央のスキニング後の頂点を前後方向に0.02単位で区切り、各区間の上端の高さの二階差分の最大絶対値を測ります。毛先とシェーダーの追加変形は含みません。

## しっぽの動き（⑫-17）

`make_cat.py` の `tail_axis` で付け根の高さを指定します。変更するときは `groom.js` の毛流れの中心と `strays/build.py` の太さ補正の中心も揃えます。ゲームでは14本のボーンの長さを保ち、各関節の目標角度に対して臨界減衰のばねを使います。先端ほどゆっくり追従します。個体ごとの揺れる速さ、先端の反り、追従時間は `strays/alley.js` の `tailRate`、`tailCurl`、`tailLag` で調整します。障害物が近いときは `motion.tailLift` に従って体の上に折り返します。

開発サーバー起動中に `TAIL_REVIEW=1 FRAMES=/tmp/cat-tails node character-test.mjs` で歩き始めから停止までの横・後方映像と、壁際、座り、休息、走行の静止画を記録します。検査対象は関節間隔、フレーム間の変位、床からの高さ、障害物回避時の後方への張り出しです。

## 顔と立ち姿（⑫-13〜⑫-16）

⑫-16 ではしっぽの付け根を中心に寄せ、腰の両側から太ももへ続く面と毛流れを調整しています。ムギの脚は `strays/build.py` で左右それぞれ 0.019 ずつ外へ移動し、同じ量だけ骨の初期位置を移しています。`TURNAROUND=1` では正面を向いたときの角膜の高さと足の位置を検査します。`PROFILE_VIEW=1 PROFILE_DETAIL=rear FRAMES=/tmp/cat-rear node character-test.mjs` で4匹の後方から歩行を確認できます。

⑫-15 では角膜の膨らみを抑え、眼窩周辺とまぶたの全ポーズを同じ量だけ奥に移しています。まぶたの弧を変更するときは `make_cat.py` の `lens` と `hero-face.js` の `span` を揃えてください。胸の下部は胸郭の動きに合わせ、のどに近づくほど首の動きに追従します。立ち姿のほか、歩行中の側面は下記の肩の撮影コマンドで確認できます。

⑫-14 では鼻先とあごを短くし、ムギの頬の張りを調整しました。口元の長さを変更するときは `hero.js` の魚の保持位置と `strays/alley.js` の鼻を寄せる距離も確認してください。

`make_cat.py` の `portrait` が頭部とまぶたの各シェイプキーを同じ座標変換で調整します。ひげは毛根を移動し、毛先には元の曲線を保ちます。虹彩の座標は頭部の変形前に角膜の UV に保存します。`hero-face.js` と4匹の GLB はセットで更新してください。`strays/build.py` では耳、頬、鼻先、目の比率を猫ごとに調整します。

開発サーバー起動中に `TURNAROUND=1 FRAMES=/tmp/cat-views node character-test.mjs` で各猫の全身5方向、顔3方向、腰と脚の拡大を撮影し、両目の虹彩の座標を確認できます。各猫のカメラ倍率は違います。同じ猫の変更前後を比較する際は同じ倍率になります。

## 被毛と動作（⑫-3〜⑫-12）

⑫-12 では、あご下の輪郭と首のボーンウェイトを調整し、頬から胸にかけて毛の長さと向きを連続的に変えています。前足が接地して体重を受けると肩甲骨が上がります。ゲームでは肩甲骨に沿った起伏とその上の皮膚のずれを別々に計算し、毛根と皮膚に同じ変位を適用します。Blender の再生には骨の動きを記録しています。開発サーバー起動中に `PROFILE_VIEW=1 PROFILE_DETAIL=shoulder FRAMES=/tmp/cat-shoulders node character-test.mjs` で肩を撮影し、左右の荷重差、皮膚の追従、停止後の収まりを検査できます。

⑫-11 では口元のひげを鼻側から頬側へ3列に分け、前後の向きと反りを調整しています。ゲームでは匂いを嗅ぐ動作や旋回に合わせて毛先を動かします。開発サーバーを起動して `WHISKERS=1 FRAMES=/tmp/cat-whiskers node character-test.mjs` を実行すると、4匹の通常時と匂いを嗅ぐ姿勢を正面、斜め、真横から確認できます。歩行時は腰の横曲げや背中の上下動を時間差で首に伝えます。

⑫-10 では左右それぞれの股関節から飛節までの距離と接地のタイミングを使い、前もも、裏もも、臀部の張りを変えます。皮膚と毛根には同じ変位と傾きを与え、毛先は加減速や着地に遅れてなびきます。濡れた状態では揺れを乾燥時の24%に抑えます。動的な変形と陰影はゲーム内で確認できます。Blender には毛の長さと向き、膝周りの縞の移行を反映しています。

開発サーバーの起動中に `PROFILE_VIEW=1 PROFILE_DETAIL=1 FRAMES=/tmp/cat-dry node character-test.mjs` を実行すると、4匹の後ろ脚を真横から撮影し、筋肉の左右差と停止後の毛先の収まりを検査します。`PROFILE_WET=1` を追加し、出力先を変えると同じ歩行位相で雨天の毛並みを比較できます。

groom.js は体表の面積に沿って同じ本数の枠内で下毛、上毛、差し毛を振り分けます。毛先の透過と逆光、濡れたときの毛束の変形はゲーム側の処理です。手前では全ての毛を描画し、PCは3.5、タッチ端末は2.5の距離から徐々に減らし、10以上離れると12%を描画します。距離によって毛の位置が変わらないよう、面積に沿ったサンプルを8群に分けて配置します。頂点バッファ自体は維持します。

make_cat.py は耳の内側、鼻、ひげ、指球、肩・腰・後ろ脚の形状を生成します。hero.js は足の接地点を保ちながら、肩甲骨、荷重時の腰の移動、しっぽの付け根と先端の追従を制御します。呼吸や踏ん張りによる体表の細かい変形は、被毛と皮膚に同じ値を渡してシェーダーで処理します。Blender のタイムラインにはボーンとまぶたの動きを記録します。

4匹の目を同時に更新する場合、主人公の bake.py まで実行後に strays/build.py を実行してください。以前のまぶたのない野良猫モデルとは互換性がありません。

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
"$BLENDER" -b --factory-startup Caitsith.blend --python-exit-code 1 -P bake.py
"$BLENDER" -b --factory-startup Caitsith.blend --python-exit-code 1 -P strays/build.py
export GAME_URL=http://127.0.0.1:5174
CAPTURE=$(mktemp -d)
POSTURE=1 BAKE_SIT=1 FRAMES="$CAPTURE" node character-test.mjs
node bake-sit.mjs "$CAPTURE"
POSTURE=1 FRAMES="$CAPTURE/review" node character-test.mjs
npm run standalone
node test.mjs
```

Three.js の座標は Y が上、前方が −Z です。Blender では Z が上、前方が +Y です。主役の制御にはボーンの名前と初期姿勢、Body メッシュ、頂点カラーが必要です。

## ⑭-1　肉球の接地と着地

footing.js は各個体の左右の前後足に独立した接地点を持つ。接地中はシーン座標で足を固定し、逆運動学の計算前に個体の縮尺と向きに合わせて戻す。急な方向転換や位置リセット、空中動作、座り・香箱、前足のアクションでは固定を解く。地形は通常の衝突判定と同じ直方体を参照し、アパートと非常階段には踏板ごとの高さを使う。体重移動は胸郭と骨盤を別々に扱う。着地の沈み込みは降下速度と滞空時間、個体の compression と rearDelay で調整する。

開発サーバー起動後、次のコマンドで平地・階段の上り下り・着地を4匹とも検査する。ゲーム用の骨格とスキニング後の足裏頂点を使用する。検査用の階段は蹴上げ 0.125 m、踏面 0.245 m。MOVIE=1 を追加すると 90 Hz のシミュレーションから3フレームおきに連番を保存する。

```sh
FOOTING=1 FRAMES=/tmp/caitsith-footing node character-test.mjs
POSTURE=1 FRAMES=/tmp/caitsith-posture node character-test.mjs
GAME_URL=http://127.0.0.1:5173 node strays-test.mjs
```

### ⑭-2　毛先の透過と濡れ方

毛の根元は皮膚に固定し、先端だけを毛束ごとの方向へ寄せる。
毛の層と寄せる方向は正規化した符号付き8ビット4成分の `bundle` に格納。
逆光と濡れた毛の反射には、スキニング後の毛の向きと主平行光を使用する。
`moisture` の各成分は背中、足先、身震い。水たまりの位置判定は路面の波紋と共通。
保存する主人公の濡れ値は従来通り1つで、局所的な差と乾きの遅れは描画時に計算する。

開発サーバー起動後、下記で4匹の同一照明下の比較画像を出力し、
足先だけの濡れ・全身の濡れ・乾燥・身震いを検査できる。

```sh
FUR_REVIEW=1 FRAMES=/tmp/caitsith-fur node character-test.mjs
TOUCH_COATS=1 FUR_REVIEW=1 FRAMES=/tmp/caitsith-fur-touch node character-test.mjs
```

### 追加対応　猫同士の視線と表情

`attention.js` で、同じシーン内の前方2.65 m以内、高低差1 m以内から注目する相手を選ぶ。
体格と足場の高さで仰角を変え、現在の相手を少し優先して視線の往復を抑える。
遮蔽物の判定は行わない。目、耳、頭の追従とヒゲの動きを連動させる。
一人称の主人公、ジャンプ、魚の運搬、鼻合わせなどでは自動追従を抑え、専用動作を優先する。
個体別の反応速度と自然なまばたきの周期は `strays/alley.js` の tempo で調整する。

- `node attention-test.mjs` で対象選択、背後、非表示、高低差、追従解除を検査。
- 開発サーバー起動後に `ATTENTION=1 node character-test.mjs` で4匹の視線移動と閉眼を検査。タッチ向けは `TOUCH_COATS=1` を追加。
- `ATTENTION_CLIP=1 FRAMES=/tmp/caitsith-attention node character-test.mjs` で各120枚の連番画像を生成。左右の目標とまばたきのタイミングは比較用に指定。

## 追加検証　短毛猫の顔と体の輪郭

ユーザー提供の猫の写真を、目の下から鼻への傾斜、ひげ袋と頬の境目、首と肩のつながりの基準にした。耳と頬の用語は [Australian Cat Federation の資料](https://www.acf.asn.au/notices/notices/Documents/ACFFelineTerminology%20-%20July2024.pdf#page=20)、落ち着いた口元とひげの曲線は [Feline Grimace Scale の写真教材](https://www.felinegrimacescale.com/practice-your-skills) を参考にした。個体や姿勢で変わる比率を、すべての猫に共通の実測値としては扱っていない。

- `make_cat.py` の `portrait` で耳、頬骨、鼻筋、あごを調整。ひげの根元とまぶたの全キーにも同じ変換を適用。肩の後ろと脇腹は体表に緩やかな曲率を加えた。姿勢変更時の脚と床の関係は従来のリグで維持する。
- `groom.js` は顔の短毛だけ毛流れに沿って細かな明暗を入れる。`hero-face.js` は虹彩外周の色と上部の反射を調整。既存の毛色、体格差、視線と瞳孔の制御を使う。
- 再生成後は `TURNAROUND=1` で目と足幅、`POSTURE=1` で立位・座位・香箱座りの接地と顔の比率、`VOICE=1` で開閉、`ATTENTION=1` で視線を検査する。いずれも開発サーバーの起動後に環境変数を付けて `node character-test.mjs` を実行する。
- `CAT_PORTRAITS=1 FRAMES=/tmp/cat-portraits node character-test.mjs` は手帳用の4匹のPNGを撮影する。耳先と両目が見えることを確認してから、野良猫3匹の画像だけを `strays/` へ反映する。タイトルは `node title-shot.mjs` で撮り直す。

## 実猫の写真との比較と再検査

耳と目は短毛猫の斜め顔の写真、肩から腰はベンチに座るキジトラと横から歩く茶トラの写真を基準にした。毛色や体格が異なるため、各写真の輪郭を4匹にそのまま転写せず、次の点を個別に確認する。

- 耳の入口に奥行きがあり、耳のふちと内側から生える短毛が耳の回転に追従すること。耳介のくぼみ、隆起、耳毛の根元のウェイトは `make_cat.py` で決める。
- 頬から首筋にかけて、細い毛の束が後ろから下に向かって重なること。`groom.js` で体側から頬の外側に毛根を再配分し、既存の総本数と遠距離での削減率は保つ。
- 下まぶたの縁に細い反射があり、目を閉じたときに角膜の光点が残らないこと。`LidMargin` の V は縁で0、毛側で1。短毛三角形には (0.5, 1) を割り当て、`hero-face.js` で短毛の法線を眼窩に沿わせる。glTFではVが反転する。
- 前脚を支える側で上腕後部が張り、脚を持ち上げると緩むこと。肩甲骨の移動と同じ入力を使い、体表と毛根の両方に適用する。
- `bake-sit.mjs` は座位で膝の前面と腰を丸め、体重を受ける腿の下部を横に広げる。尻尾と足先は対象から除く。接地は毛先を除くメッシュ上で測る。

`PROFILE_ALL=1 PROFILE_VIEW=1 FRAMES=/tmp/cat-walk node character-test.mjs` で4匹それぞれ120フレームを30fps相当で出力する。同じ場所で歩行周期を観察する撮影であり、ゲーム中の移動速度の測定には使わない。顔は `TURNAROUND=1`、閉眼は `ATTENTION=1`、姿勢は `POSTURE=1`、段差と着地は `FOOTING=1`、被毛は `FUR_REVIEW=1` で確認する。

## ⑰-3 追加検証　鳴き始めから閉口まで

- [Green eyed cat](https://commons.wikimedia.org/wiki/File:Green_eyed_cat.webm) の冒頭と5.25〜5.67秒を主に参照。向きを補正した正面の連続画像では、目を開けたまま下顎が下がり、短く下の歯が見え、口の隙間が次第に狭まる。舌先は下唇の内側に収まる。
- [Ljubljana の猫](https://commons.wikimedia.org/wiki/File:2022-10-18_LJUBLJANA_Doma_CARNIVORA_Felis_catus_DOMA%C4%8CA_MA%C4%8CKA_4.webm) の3.7〜4.4秒は斜め上からの小さな開口を確認。[子猫の映像](https://commons.wikimedia.org/wiki/File:Cat_meowing_into_camera.webm) は比較にとどめた。いずれも映像や音声をゲームには同梱していない。
- 主人公は発声時間の22.5%で最大開口、95%までに閉口する。これは既存の鳴き声に合わせた演出値。口腔の暗部はシェーダー、舌と歯はThree.jsのメッシュ、顎は既存の Mandible を使う。目と耳の反応は小さくし、視線と聞き耳を優先する。
- VOICE=1 の検証は meow-front、meow-angle、meow-side、meow-closing を出力する。ピークと閉じかけの下歯、顎先の移動量と復帰、連動するまぶた、喉鳴らしと魚の運搬時の閉口を確認する。

<a id="coat174"></a>
## ⑰-4　主人公の短毛と雨

- [日なたの茶トラ](https://commons.wikimedia.org/wiki/File:Orange-tabby-cat-sun.jpg)と[上からの顔](https://commons.wikimedia.org/wiki/File:Orange_tabby_cat_looking_up_high_angle_view_02.jpg)を参考に、鼻筋から額へ向かう短毛、目の横を回って頬に広がる毛、下向きの胸毛、肩から脚へ短くなる毛を調整。胸骨付近で一列だけ急変していた法線を毛の生成前に補間する。
- [逆光の猫](https://commons.wikimedia.org/wiki/File:Backlit_cat.jpg)と[少し濡れた茶トラ](https://commons.wikimedia.org/wiki/File:Slightly_Wet_Orange_Cat.jpg)では光源側の細い毛が目立つ。ゲームでは最初の平行光源と視線、毛の向き、毛先までの距離で透過光を近似。物理シミュレーションは行わない。
- [濡れた猫の脇腹](https://commons.wikimedia.org/wiki/File:Wet_cat_%28576220378%29.jpg)は毛束の不均一な間隔だけを参照。頭頂と顎下の濡れ方を分け、長い毛の先ほど束に寄せて下げる。上毛は一部を残す。
- 写真は観察用。ゲーム用の繊維・毛束・下毛・色むらは coat-texture.js で256角のRGBAデータとして生成。ミップマップを含め約341 KiB。地肌と毛が同じテクスチャを共有する。Blenderの Groom には乾いた状態の形と頂点色、ウェイトを反映。濡れと透過光はThree.js側で評価する。
- FUR_REVIEW で4匹を各10枚撮影。TOUCH_COATS の有無で主人公26,970本と93,000本を確認。胸と足先の平均毛長、乾燥、水たまり、全身の濡れ、乾き戻り、身震い、逆光の点灯と消灯を検査。ほかの3匹への展開は⑰-6。

<a id="pose175"></a>
## ⑰-5　主人公の姿勢・歩行・跳躍

資料は観察に使用。体格の異なる猫の写真と映像なので、角度・速度を一律に転写せず、体重を受ける位置と関節の動く順序を比較した。

| 動作 | 実猫の資料 | ゲームで見直した点 |
|---|---|---|
| 立ち | [正面](https://commons.wikimedia.org/wiki/File:Tabby_cat_standing_on_tile.jpg)・[横](https://commons.wikimedia.org/wiki/File:Grey_classic_tabby.jpg) | 前足の幅と尾の中ほどの持ち上がりを抑え、周囲を見る頭の高さを維持 |
| 歩行 | [連続写真・Plate 716の上段](https://commons.wikimedia.org/wiki/File:Animal_locomotion._Plate_716_%28Boston_Public_Library%29.jpg)・[前](https://commons.wikimedia.org/wiki/File:Ocicat_Rizzo_moving.jpg)・[後ろ](https://commons.wikimedia.org/wiki/File:Cat_walking_on_the_snow-Zanastardust.jpg) | 同じ側の後脚と前脚の着地間隔を広げ、荷重中の足を中心線に寄せる。歩き出すと頭と尾が少し下がる |
| 座り | [斜め](https://commons.wikimedia.org/wiki/File:Cat_sitting_with_beautiful_posture.jpg)・[側面](https://commons.wikimedia.org/wiki/File:Sitting_cat.JPG)・[後ろ](https://commons.wikimedia.org/wiki/File:Cat_Sitting_01.JPG) | 肩と肘が外に張るのを抑え、頭より後ろから前脚を下ろす。腰の両側を広げる |
| 香箱座り | [斜め前](https://commons.wikimedia.org/wiki/File:Cute_cat_in_loaf_position.jpg)・[伏せた後ろ姿](https://commons.wikimedia.org/wiki/File:Cat_lying%2C_from_behind.JPG) | 頭を肩の間へ下げ、尾を床に寄せる。座位からの移行時に腰が浮き上がらないようにした |
| ジャンプ | [庭の跳躍](https://commons.wikimedia.org/wiki/File:Katzensprung_in_Zeitlupe.webm)・[建物間の跳躍](https://commons.wikimedia.org/wiki/File:Salto_-_Cat_Jump.webm) | 上昇中は経過時間と残りの上昇時間から動作の進み具合を求める。後脚を伸ばしてから足首を畳み、前脚を着地点へ伸ばす |

ゲーム側は POSTURE_REVIEW=1 FRAMES=/tmp/caitsith-pose node character-test.mjs で正面、斜め40度、側面、背面と歩行の途中を計71枚出力。跳躍は姿勢比較のため高さの移動を除外。実際の軌道は poses.mjs で確認する。POSTURE、TAIL_REVIEW、FOOTING も実行。体積感は同じ投影での輪郭と関節長で比較しており、閉じたメッシュの体積測定ではない。跳躍の実写は主に側面で、他方向はゲーム内で左右の重なりや接地を検査した。Blender の歩行から跳躍までの既存180フレームも更新。座位と香箱の切り替えはゲーム内で確認する。

<a id="cats176"></a>
## ⑰-6　4匹の再検証と描画負荷

3匹の胴体を主人公と同じ閉じた面構成に更新した。下顎と上下左右のまぶたを加え、耳を含む支点を顔の変形に追従させた。1匹あたり39本から44本、胴体は123,892から107,504三角形。野良猫3匹の配布前GLBの合計は29,326,808から25,869,756バイト。主人公のGLBには変更なし。

| 猫 | 維持した特徴 | PCの毛の本数 | 着地で後脚が遅れる時間 |
|---|---|---:|---:|
| 主人公 | 茶トラ、白い足先 | 93,000 | 78 ms |
| スミ | 黒い短毛、胸の白斑、細身で歩幅が広い | 33,000 | 67 ms |
| ムギ | 三毛、厚い被毛、広い肩幅、ゆったりした足運び | 54,000 | 89 ms |
| ハチ | 白い被毛、小柄、足を高く上げる動き | 31,000 | 56 ms |

着地は FOOTING の落下試験で前脚と後脚の接地フレームの差を90 Hzで換算。平地の歩行で足先の最下点はスミで約0.2 mm、ムギで約0.4 mm床面を下回る瞬間があった。いずれも既存の許容範囲内。静止した3姿勢では4匹の左右前後の足の地肌が床上約2〜3.5 mmに収まる。香箱の尾の地肌の最低点は全員11 mm未満。尾の芯の検査はスミの細さを反映し、体表の検査は全員同一。立位の前足の幅の検査は⑰-5で片側8 mmずつ内に寄せた分を反映し、ムギの片側19 mmの差も検査する。

### 計測条件

Chromeで同一の開発サーバー、同じ画角と設定を使用。CAT_BENCH=1 node strays-test.mjs を変更前後とも各3回。タッチ設定では TOUCH_COATS=1 を追加。各回15フレーム準備後、60フレームを計測。1ピクセルの同期読み出しを含む経過時間で、各回の中央値と95パーセンタイルのそれぞれの中央値を掲載。画面のリフレッシュを待たない。GPU単体の時間、実効fps、iPhone実測とは異なる。

| 条件 | 描画呼び出し数 | 三角形数の変化 | 中央値の変化 | 95パーセンタイルの変化 |
|---|---:|---:|---:|---:|
| PC 1100×700 路地 | 650 | 2,032,499 → 1,997,344 | 15.9 → 16.2 ms | 25.2 → 25.0 ms |
| PC 4匹 | 84 | 862,610 → 828,644 | 3.9 → 3.7 ms | 4.6 → 4.5 ms |
| タッチ 899×572 路地 | 650 | 1,810,983 → 1,775,827 | 12.5 → 12.4 ms | 20.6 → 20.8 ms |
| タッチ 4匹 | 84 | 711,052 → 677,086 | 2.3 → 2.3 ms | 3.2 → 2.7 ms |

路地は第一章ハチの箱付近でゲームの更新と描画を実行。4匹の比較は同じモデルを無地の背景に並べた歩行試験で、路地の距離別メッシュ選択を引き継ぐためスミだけ遠景用。両条件とも呼び出し数は不変。計測間のばらつきがあり、路地での処理時間短縮は確認できない。

POSTURE_REVIEW=1 node character-test.mjs で4匹各71枚を出力。ジャンプ中の脚と、座りから香箱に移る腰の高さも検査する。POSTURE、TURNAROUND、VOICE、TAIL_REVIEW、FUR_REVIEW、FOOTING は各フラグを個別に指定。図鑑は CAT_PORTRAITS で再撮影する。
