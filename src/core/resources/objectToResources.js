/**
 * ============================================================
 * 物体 → 資源の対応表（objectToResources）
 * ============================================================
 *
 * 【このファイルは何か】
 * 「この物体には、どの資源がどれくらい入っているか」を人手で記述した表です。
 * キーは objectTypes.js の objectId、値は resourceTypes.js の resourceId への参照です。
 *
 * 資源を文字列ではなく resourceId で参照しているのが要点です。
 * これにより表記揺れ（「アルミニウム」「アルミ」）が原理的に起きず、
 * 資源側の情報（供給リスク・輸出入・価格）を対応表に一切触れずに追加できます。
 *
 * 【amount の意味 ― 量だけを表す3値】
 *   major … 重量の主要部分を占める。これを取り除くと物体の形が成立しない
 *   minor … 一定量が含まれる（おおむね数％以上）
 *   trace … ごく微量（おおむね1％未満）
 *
 * 【重要】amount は「重量の多寡」だけを表し、「重要度」は表しません。
 * 「量は少ないが供給リスクが高い」資源（リチウム、レアアースなど）は
 * amount では trace になりますが、それは軽視ではありません。
 * 供給リスクは resourceTypes.js 側の supplyRisk が担当します。
 *
 * この2軸分離が本設計の核心です。理由は resourceTypes.js の冒頭コメントに書いてありますが、
 * 要点は「リチウムの供給リスクはスマホでも車でも同じなので、物体ごとに判断する必要がない」
 * ということです。1つの列に両方の意味を詰め込むと判断がブレます。
 *
 * 【判断に迷ったときのルール】
 * 迷ったら必ず低い方（major より minor、minor より trace）に倒してください。
 * 後から上げるのは簡単ですが、過大に書いてしまうと訂正時に信頼を損ないます。
 * 判断に自信がない箇所は、その行にコメントで理由を残しておくと後の見直しが楽になります。
 *
 * 【未登録の物体の扱い】
 * この表に載っていない objectId は「資源が無い」のではなく「まだ書いていない」です。
 * この区別は resourceResolver.js が担当し、未登録には空配列ではなく null を返します。
 * 空配列と同一視すると、将来「素材が確定しない物体」を追加したときに区別できなくなります。
 *
 * 【現在の進捗】
 * 最終的に20件を予定していますが、まず形を確認するため3件だけ書いています。
 *   実装済み: smartphone / headphones / mouse
 *   予定:     laptop tablet television monitor keyboard camera cable
 *             refrigerator microwave car bicycle chair table bottle cup book scissors
 *
 * この3件を選んだのは、設計が機能するかを確かめるのに都合が良いためです。
 *   smartphone … 資源数が最多で、「量は少ないがリスクが高い」資源が集中する
 *   headphones … ネオジム磁石のレアアースが主役で、上記の典型例
 *   mouse      … 最小構成。単純な物体でも無理なく書けるかの確認
 *
 * 【意図的に対応表を作らない物体】
 *   person / dog / cat / plant / flower / potted_plant … 工業資源の対象外
 *   bag / box / container / toy / light / lamp … 同じ名前でも素材が全く違い特定できない
 *   computer … laptop と重複するため laptop 側に書く
 */

/**
 * amount の値と、表示・並び替えのための優先順位。
 * 配列の順序がそのまま「量の多い順」になっており、
 * resourceResolver.js がこの順序を使って資源を並べ替えます。
 */
export const AMOUNT_LEVELS = ["major", "minor", "trace"];

/** amount の日本語表示名。UI に出すときはこれを使います。 */
export const amountLabelsJa = {
  major: "主要",
  minor: "一定量",
  trace: "微量",
};

export const objectToResources = {
  // ==========================================================
  // スマートフォン
  // ==========================================================
  // 本プロダクトの主役になる物体です。日用品でありながら、
  // 電池・基板・ディスプレイという3つの異なる技術の集合体なので、
  // 供給リスクの高い資源が最も多く含まれます。
  //
  // 重量の目安（一般的な機種で本体約170g）を根拠に amount を判定しています。
  smartphone: [
    // 外装。フレームがアルミ、前面と背面がガラスという構成が一般的です。
    { resourceId: "aluminum", amount: "major" },
    { resourceId: "glass", amount: "major" },

    // 内部フレーム・接着層・コネクタなど。種類が特定できないため plastic を使用。
    { resourceId: "plastic", amount: "minor" },

    // 基板の配線、電池の集電体、各種コイル。
    { resourceId: "copper", amount: "minor" },

    // 電池の正極材（コバルト酸リチウム）。電池セル約30gのうち正極が数g分あり、
    // 本体重量の数％に達するため minor としています。
    { resourceId: "cobalt", amount: "minor" },

    // 電池の負極材。コバルトと同程度の量が入っています。
    { resourceId: "graphite", amount: "minor" },

    // 【要注意】重量では1%未満なので trace ですが、これは軽視ではありません。
    // 電池の要であり、供給リスクの議論では主役です。
    // その重要性は resourceTypes.js の supplyRisk が表現します。
    { resourceId: "lithium", amount: "trace" },

    // 基板の接点めっき。3TG（紛争鉱物）の一つ。
    { resourceId: "gold", amount: "trace" },

    // はんだの主成分。3TG の一つ。
    { resourceId: "tin", amount: "trace" },

    // 小型大容量コンデンサ。基板に多数実装されています。3TG の一つ。
    { resourceId: "tantalum", amount: "trace" },

    // 振動モーターの重り。3TG の一つ。
    { resourceId: "tungsten", amount: "trace" },

    // スピーカーと振動モーターのネオジム磁石。
    { resourceId: "rare_earth", amount: "trace" },

    // タッチパネルの透明電極（ITO = 酸化インジウムスズ）。
    // ディスプレイを持つ物体に特有の資源です。
    { resourceId: "indium", amount: "trace" },

    // 各種半導体チップの基材。チップ自体が小さいため量は微少です。
    { resourceId: "silicon", amount: "trace" },
  ],

  // ==========================================================
  // ヘッドホン
  // ==========================================================
  // 「量は少ないが供給リスクが高い」を最も分かりやすく示す物体です。
  // 音を出す仕組みの中心がネオジム磁石なので、レアアースが機能上不可欠ですが、
  // 重量比で見ると1%未満しかありません。
  //
  // 【既知の課題】objectId の headphones は有線と無線の両方を指してしまいます。
  // 両者は構成が大きく異なる（無線には電池と通信チップが入る）ため、
  // ここでは有線を基準にしつつ、無線に含まれる資源も trace で載せています。
  // 将来この曖昧さが問題になったら、objectId の分割を検討してください。
  headphones: [
    // ハウジング（本体の殻）。この用途では ABS 樹脂が業界標準です。
    { resourceId: "abs_resin", amount: "major" },

    // ネオジム磁石は Nd2Fe14B という組成で、重量の約7割が鉄です。
    // つまり「磁石を入れる」と鉄も一緒に入ってきます。
    // ヘッドバンドのばね材にも使われます。
    { resourceId: "iron_steel", amount: "minor" },

    // ボイスコイル（振動板を動かすコイル）とケーブルの芯線。
    { resourceId: "copper", amount: "minor" },

    // イヤーパッドのクッション材。合成皮革の表皮もポリウレタンが一般的です。
    { resourceId: "polyurethane", amount: "minor" },

    // ケーブルの被覆。有線モデルの場合のみ。
    { resourceId: "pvc_resin", amount: "minor" },

    // 【この物体の要】ドライバー（発音部）のネオジム磁石。
    // 重量比では1%未満ですが、これが無いと音が出ません。
    // amount = trace でありながら最重要という、2軸分離の典型例です。
    { resourceId: "rare_earth", amount: "trace" },

    // プラグやコネクタの接点めっき。
    { resourceId: "gold", amount: "trace" },

    // 無線モデルの通信チップ・アンプIC。
    { resourceId: "silicon", amount: "trace" },

    // 無線モデルの内蔵電池。有線モデルには含まれません。
    { resourceId: "lithium", amount: "trace" },
  ],

  // ==========================================================
  // マウス
  // ==========================================================
  // 最小構成の確認用です。樹脂の殻・基板・センサーだけという単純な物体でも
  // 対応表が自然に書けるかを検証する目的で選びました。
  // 資源数が7件と少なくても、表示上おかしくならないことを確認します。
  mouse: [
    // 筐体。ヘッドホンと同じく ABS 樹脂が一般的です。
    { resourceId: "abs_resin", amount: "major" },

    // 基板の配線、ケーブルの芯線、スイッチの接点。
    { resourceId: "copper", amount: "minor" },

    // 重量を出すためのウェイト、ねじ、クリックスイッチのばね。
    { resourceId: "iron_steel", amount: "minor" },

    // ケーブルの被覆。有線モデルの場合のみ（ヘッドホンと同じ課題があります）。
    { resourceId: "pvc_resin", amount: "minor" },

    // 光学センサーとマイコンのチップ基材。
    { resourceId: "silicon", amount: "trace" },

    // スイッチ接点やコネクタのめっき。
    { resourceId: "gold", amount: "trace" },

    // スクロールホイールの外周やグリップ部分。
    { resourceId: "rubber", amount: "trace" },
  ],
};

/** 対応表が登録されている objectId の一覧。 */
export const MAPPED_OBJECT_IDS = Object.keys(objectToResources);
